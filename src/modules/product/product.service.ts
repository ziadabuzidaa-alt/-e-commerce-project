import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CreateProductDto,
  findParamsProductsDto,
} from './dto/create-product.dto.js';
import {
  UpdateParamsProductDto,
  UpdateProductDto,
} from './dto/update-product.dto.js';
import { UserDocument } from '../../models/user.model.js';
import { IFile } from '../../common/interfaces/multer.interface.js';
import { productRepository } from '../../common/repository/product.repository.js';
import { BrandRepository } from '../../common/repository/brand.repository.js';
import { CategoryRepository } from '../../common/repository/category.respository.js';
import { S3Service } from '../../common/services/s3.service.js';
import { randomUUID } from 'crypto';
import { IProduct } from '../../common/interfaces/product.interface.js';
import { Types } from 'mongoose';
import { PaginationQueryDto } from '../../common/utils/paginate.dto.js';
import { IPaginate } from '../../common/interfaces/paginate.interface.js';
import { CacheService } from '../../common/services/caching/cache.service.js';
const user_SELECT = 'firstName lastName role email';
const user_POPULATE = [{ path: 'createdBy', select: user_SELECT }];
@Injectable()
export class ProductService {
  constructor(
    private readonly productRepo: productRepository,
    private readonly brandRepo: BrandRepository,
    private readonly categoryRepo: CategoryRepository,
    private readonly redis: CacheService,
    private readonly s3: S3Service,
  ) {}
  async clearCache(user: UserDocument) {
    return await this.redis.deleteKey(
      this.redis.getCacheKey('/cart', user._id.toString()),
    );
  }
  async createProduct(
    {
      brandId,
      categoryId,
      description,
      name,
      originalPrice,
      stock,
      salePrice,
      discountPercent = 0,
    }: CreateProductDto,
    user: UserDocument,
    file: IFile,
    files?: IFile[],
  ): Promise<IProduct> {
    const category = await this.categoryRepo.findOne({
      filter: { _id: categoryId },
    });
    if (!category) {
      throw new NotFoundException('There is No Category Like That');
    }

    const brand = await this.brandRepo.findOne({
      filter: { _id: brandId },
    });
    if (!brand) {
      throw new NotFoundException('There is No Brand Like That');
    }

    const imageFolder = randomUUID();
    const uploadedKeys: string[] = [];

    try {
      const image = await this.s3.uploadAsset({
        file,
        path: `Products/${imageFolder}/image`,
      });
      uploadedKeys.push(image);

      let subImages: string[] = [];
      if (files?.length) {
        subImages = await this.s3.uploadAssets({
          files,
          path: `Products/${imageFolder}/subImages`,
        });
        uploadedKeys.push(...subImages);
      }

      const product = await this.productRepo.createOne({
        data: {
          name,
          description,
          image,
          subImages,
          discountPercent,
          originalPrice,
          stock,
          salePrice,
          brandId,
          categoryId,
          createdBy: user._id,
        },
      });
      await this.clearCache(user);
      return product.toJSON();
    } catch (error) {
      if (uploadedKeys.length) {
        await this.s3.deleteFiles({
          Keys: uploadedKeys.map((Key) => ({ Key })),
        });
      }
      throw error;
    }
  }
  async updateProduct(
    {
      brandId,
      categoryId,
      description,
      name,
      discountPercent,
      originalPrice,
      salePrice,
      stock,
      removeSubImages,
    }: UpdateProductDto,
    { productId }: UpdateParamsProductDto,
    user: UserDocument,
    file?: IFile,
    files?: IFile[],
  ): Promise<IProduct> {
    const product = await this.productRepo.findOne({
      filter: { _id: productId },
    });
    if (!product) {
      throw new NotFoundException('There is no product like that');
    }

    if (categoryId) {
      const category = await this.categoryRepo.findOne({
        filter: { _id: categoryId },
      });
      if (!category) throw new NotFoundException('Category not found');
      product.categoryId = categoryId as Types.ObjectId;
    }
    if (brandId) {
      const brand = await this.brandRepo.findOne({ filter: { _id: brandId } });
      if (!brand) throw new NotFoundException('Brand not found');
      product.brandId = brandId as Types.ObjectId;
    }

    if (name) {
      const duplicated = await this.productRepo.findOne({
        filter: { name, _id: { $ne: productId }, paranoid: false },
      });
      if (duplicated) {
        throw new ConflictException(
          'This name already exists in another product',
        );
      }
      product.name = name;
    }

    if (description !== undefined) product.description = description;
    if (stock !== undefined) product.stock = stock;
    if (originalPrice !== undefined) product.originalPrice = originalPrice;
    if (salePrice !== undefined) product.salePrice = salePrice;
    if (discountPercent !== undefined)
      product.discountPercent = discountPercent;

    const imageFolder = randomUUID();
    const uploadedKeys: string[] = [];
    let oldImage: string | undefined;
    let imagesToDelete: string[] = [];

    try {
      if (file) {
        oldImage = product.image;
        const newImage = await this.s3.uploadAsset({
          file,
          path: `uploads/Products/${imageFolder}/image`,
        });
        uploadedKeys.push(newImage);
        product.image = newImage;
      }

      if (removeSubImages?.length) {
        imagesToDelete = removeSubImages.filter((key) =>
          product.subImages.includes(key),
        );
        product.subImages = product.subImages.filter(
          (key) => !imagesToDelete.includes(key),
        );
      }

      if (files?.length) {
        const newSubImages = await this.s3.uploadAssets({
          files,
          path: `uploads/Products/${imageFolder}/subImages`,
        });
        uploadedKeys.push(...newSubImages);
        product.subImages = [...product.subImages, ...newSubImages];
      }

      product.updatedBy = user._id;
      await product.save();
    } catch (error) {
      if (uploadedKeys.length) {
        await this.s3.deleteFiles({
          Keys: uploadedKeys.map((Key) => ({ Key })),
        });
      }
      throw error;
    }

    if (oldImage) {
      await this.s3.deleteFile({ Key: oldImage });
    }
    if (imagesToDelete.length) {
      await this.s3.deleteFiles({
        Keys: imagesToDelete.map((Key) => ({ Key })),
      });
    }
    await this.clearCache(user);

    return product.toJSON();
  }

  findAll = async ({
    page,
    size,
    search,
  }: PaginationQueryDto): Promise<IPaginate<IProduct>> => {
    const escaped = search?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const products = await this.productRepo.paginate({
      filter: {
        ...(escaped ? { name: { $regex: escaped, $options: 'i' } } : {}),
      },

      projection: {
        name: 1,
        image: 1,
        slug: 1,
        brandId: 1,
        categoryId: 1,
        createdBy: 1,
        originalPrice: 1,
        salePrice: 1,
        finalPrice: 1,
        discountPercent: 1,
        stock: 1,
        createdAt: 1,
        updatedAt: 1,
      },
      options: { sort: { createdAt: -1 }, populate: user_POPULATE },
      page,
      size,
    });
    products.docs = (await Promise.all(
      products.docs.map(async (product) => ({
        ...product.toJSON(),
        image: await this.s3.getAssetUrl({ Key: product.image }),
      })),
    )) as any;
    return products;
  };
  async findProduct({ productId }: findParamsProductsDto): Promise<IProduct> {
    const product = await this.productRepo.findOne({
      filter: { _id: productId },
    });
    if (!product) {
      throw new NotFoundException('There is no product like that');
    }
    return product.toJSON();
  }
}
