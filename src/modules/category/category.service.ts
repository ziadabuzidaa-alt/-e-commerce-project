import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import {
  UpdateCategoryDto,
  UpdateParamsCategoryDto,
} from './dto/update-category.dto.js';
import { UserDocument } from '../../models/user.model.js';
import { IFile } from '../../common/interfaces/multer.interface.js';
import { ICategory } from '../../common/interfaces/category.interface.js';
import { CategoryRepository } from '../../common/repository/category.respository.js';
import { S3Service } from '../../common/services/s3.service.js';
import { BrandRepository } from '../../common/repository/brand.repository.js';
import { generateSlug } from '../../common/utils/slug.utils.js';
import { Types } from 'mongoose';
import { DeleteParamsCategoryDto } from './dto/delete-category-dto.js';
import { PaginationQueryDto } from '../../common/utils/paginate.dto.js';
import { IPaginate } from '../../common/interfaces/paginate.interface.js';
const Brand_SELECT = 'name image price slug';
const Brand_POPULATE = [{ path: 'brandsIds', select: Brand_SELECT }];
@Injectable()
export class CategoryService {
  constructor(
    private readonly categoryRepo: CategoryRepository,
    private readonly brandRepo: BrandRepository,
    private readonly S3: S3Service,
  ) {}
  async createCategory(
    { name, brandsIds = [] }: CreateCategoryDto,
    user: UserDocument,
    file: IFile,
  ): Promise<ICategory> {
    const duplicatedCategory = await this.categoryRepo.findOne({
      filter: { name, paranoid: false },
    });
    if (duplicatedCategory) {
      throw new ConflictException('Category Already Exist');
    }

    if (brandsIds.length) {
      const brands = await this.brandRepo.find({
        filter: { _id: { $in: brandsIds } },
      });
      if (brands.length !== brandsIds.length) {
        throw new NotFoundException('Some brands not found');
      }
    }

    const image = await this.S3.uploadAsset({ file, path: 'Categories' });

    try {
      const category = await this.categoryRepo.createOne({
        data: { name, image, brandsIds, createdBy: user._id },
      });
      return category.toJSON();
    } catch (error) {
      await this.S3.deleteFile({ Key: image });
      throw error;
    }
  }

  findAll() {
    return `This action returns all category`;
  }

  findOne(id: number) {
    return `This action returns a #${id} category`;
  }

  async updateCategory(
    { categoryId }: UpdateParamsCategoryDto,
    { name, brandsIds, removeBrandIds }: UpdateCategoryDto,
    user: UserDocument,
    file?: IFile,
  ): Promise<ICategory> {
    const category = await this.categoryRepo.findOne({
      filter: { _id: categoryId },
    });
    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (brandsIds?.length) {
      const brands = await this.brandRepo.find({
        filter: { _id: { $in: brandsIds } },
      });
      if (brands.length !== new Set(brandsIds.map(String)).size) {
        throw new NotFoundException('Some brands not found');
      }
    }

    if (brandsIds?.length || removeBrandIds?.length) {
      const removed = new Set((removeBrandIds ?? []).map(String));
      const merged = new Set([
        ...category.brandsIds.map(String),
        ...(brandsIds ?? []).map(String),
      ]);
      category.brandsIds = [...merged]
        .filter((id) => !removed.has(id))
        .map((id) => new Types.ObjectId(id));
    }

    if (name) {
      const duplicated = await this.categoryRepo.findOne({
        filter: { name, _id: { $ne: categoryId }, paranoid: false },
      });
      if (duplicated) {
        throw new ConflictException(
          'This name already exists in another category',
        );
      }
      category.name = name;
    }

    let oldImage: string | undefined;
    let newImage: string | undefined;
    if (file) {
      oldImage = category.image;
      newImage = await this.S3.uploadAsset({ file, path: 'Categories' });
      category.image = newImage;
    }

    category.updatedBy = user._id;

    try {
      await category.save();
    } catch (error) {
      if (newImage) await this.S3.deleteFile({ Key: newImage });
      throw error;
    }

    if (oldImage) {
      await this.S3.deleteFile({ Key: oldImage });
    }
    return category.toJSON();
  }

  public async removeCategory(
    { categoryId }: DeleteParamsCategoryDto,
    user: UserDocument,
  ): Promise<void> {
    const category = await this.categoryRepo.findOne({
      filter: { _id: categoryId, paranoid: false },
    });
    if (!category) {
      throw new NotFoundException('There is no category like that');
    }
    await this.categoryRepo.deleteOne({
      filter: { _id: categoryId, force: true },
    });
    await this.S3.deleteFile({ Key: category.image });
  }

  public findAllCategories = async ({
    page,
    size,
    search,
  }: PaginationQueryDto): Promise<IPaginate<ICategory>> => {
    const escaped = search?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const categories = await this.categoryRepo.paginate({
      filter: {
        ...(escaped ? { name: { $regex: escaped, $options: 'i' } } : {}),
      },
      projection: { name: 1, image: 1, slug: 1, brandsIds: 1 },
      options: {
        sort: { createdAt: -1 },
        populate: Brand_POPULATE,
      },
      page,
      size,
    });

    categories.docs = (await Promise.all(
      categories.docs.map(async (category) => {
        const data = category.toJSON() as any;
        data.image = await this.S3.getAssetUrl({ Key: data.image });
        data.brandsIds = await Promise.all(
          (data.brandsIds ?? []).map(async (brand: any) => ({
            ...brand,
            image: await this.S3.getAssetUrl({ Key: brand.image }),
          })),
        );
        return data;
      }),
    )) as any;

    return categories;
  };
  async findCategory({
    categoryId,
  }: UpdateParamsCategoryDto): Promise<ICategory> {
    const category = await this.categoryRepo.findOne({
      filter: { _id: categoryId },
    });
    if (!category) {
      throw new NotFoundException('There is no category like that');
    }
    return category.toJSON();
  }
}
