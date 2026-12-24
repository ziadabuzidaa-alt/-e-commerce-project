import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateBrandDto } from './dto/create-brand.dto.js';
import {
  UpdateBrandDto,
  UpdateParamsBrandDto,
} from './dto/update-brand.dto.js';
import { UserDocument } from '../../models/user.model.js';
import { IFile } from '../../common/interfaces/multer.interface.js';
import { UserRepository } from '../../common/repository/user.repository.js';
import { S3Service } from '../../common/services/s3.service.js';
import { BrandRepository } from '../../common/repository/brand.repository.js';
import { IBrand } from '../../common/interfaces/brand.interface.js';
import { generateSlug } from '../../common/utils/slug.utils.js';
import { DeleteParamsBrandDto } from './dto/delete-brand.dto.js';
import { PaginationQueryDto } from '../../common/utils/paginate.dto.js';
import { IPaginate } from '../../common/interfaces/paginate.interface.js';
const Brand_SELECT = ['name', 'image', 'price'];
@Injectable()
export class BrandService {
  constructor(
    private readonly S3: S3Service,
    private readonly brandRepo: BrandRepository,
  ) {}
  async createBrand(
    { name, price }: CreateBrandDto,
    user: UserDocument,
    file: IFile,
  ): Promise<IBrand> {
    const duplicatedBrand = await this.brandRepo.findOne({
      filter: { name, paranoid: false },
    });
    if (duplicatedBrand) {
      throw new ConflictException('Brand Already Exist');
    }
    const image = await this.S3.uploadAsset({
      file,
      path: `Brands`,
    });
    const brand = await this.brandRepo.createOne({
      data: {
        name,
        image,
        price,
        createdBy: user._id,
      },
    });
    if (!brand) {
      await this.S3.deleteFile({ Key: image });
      throw new BadRequestException('Fail To Create This Brand');
    }
    return brand.toJSON();
  }
  async updateBrand(
    { brandId }: UpdateParamsBrandDto,
    { name }: UpdateBrandDto,
    user: UserDocument,
    file: IFile,
  ): Promise<IBrand> {
    const brand = await this.brandRepo.findOne({
      filter: {
        _id: brandId,
        paranoid: false,
      },
    });
    let oldImage!: string;
    if (!brand) {
      throw new NotFoundException('There is no brand like that');
    }
    if (name) {
      if (
        await this.brandRepo.findOne({
          filter: { name, _id: { $ne: brandId } },
        })
      ) {
        throw new ConflictException(
          'Can Not with The  Name That Exists In another Brand',
        );
      }
      brand.name = name;
      brand.slug = generateSlug(brand.name);
    }
    if (file) {
      brand.image = await this.S3.uploadAsset({ file, path: 'Brands' });
    }
    brand.updatedBy = user._id;
    await brand.save();
    if (oldImage) {
      await this.S3.deleteFile({ Key: oldImage });
    }
    return brand.toJSON();
  }

  public async removeBrand({ brandId }: DeleteParamsBrandDto): Promise<void> {
    const brand = await this.brandRepo.findOne({
      filter: { _id: brandId, paranoid: false },
    });
    if (!brand) {
      throw new NotFoundException('There is no brand like that');
    }
    await this.brandRepo.deleteOne({
      filter: { _id: brandId, force: true },
    });
    await this.S3.deleteFile({ Key: brand.image });
  }

  public findAllBrands = async ({
    page,
    size,
    search,
  }: PaginationQueryDto): Promise<IPaginate<IBrand>> => {
    const escaped = search?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const brands = await this.brandRepo.paginate({
      filter: {
        ...(escaped ? { name: { $regex: escaped, $options: 'i' } } : {}),
      },
      projection: { name: 1, image: 1, slug: 1 },
      options: { sort: { createdAt: -1 } },
      page,
      size,
    });

    brands.docs = (await Promise.all(
      brands.docs.map(async (brand) => ({
        ...brand.toJSON(),
        image: await this.S3.getAssetUrl({ Key: brand.image }),
      })),
    )) as any;
    return brands;
  };

  async findBrand({ brandId }: DeleteParamsBrandDto): Promise<IBrand> {
    const brand = await this.brandRepo.findOne({
      filter: { _id: brandId },
    });
    if (!brand) {
      throw new NotFoundException('There is no brand like that');
    }
    return brand.toJSON();
  }
}
