import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseInterceptors,
  UploadedFiles,
  BadRequestException,
  Query,
} from '@nestjs/common';
import { ProductService } from './product.service.js';
import {
  CreateProductDto,
  findParamsProductsDto,
} from './dto/create-product.dto.js';
import {
  UpdateParamsProductDto,
  UpdateProductDto,
} from './dto/update-product.dto.js';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import {
  cloudMulter,
  fileFeildValidation,
} from '../../common/utils/multer/local.multer.js';
import { Auth } from '../../common/decorators/auth.decorators.js';
import { RoleEnum } from '../../common/enums/user.enums.js';
import { User } from '../../common/decorators/user.decorator.js';
import { IFile } from '../../common/interfaces/multer.interface.js';
import type { UserDocument } from '../../models/user.model.js';
import { PaginationQueryDto } from '../../common/utils/paginate.dto.js';
import { IPaginate } from '../../common/interfaces/paginate.interface.js';
import { IProduct } from '../../common/interfaces/product.interface.js';
import { CustomCacheInterceptor } from '../../common/Interceptors/cache.interceptors.js';
import { TTL } from '../../common/decorators/ttl.decorator.js';

@Controller('product')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'image', maxCount: 1 },
        { name: 'subImages', maxCount: 5 },
      ],
      cloudMulter({ validation: fileFeildValidation.Image, fileSize: 5 }),
    ),
  )
  @Auth([RoleEnum.ADMIN])
  @Post('createProducts')
  createProduct(
    @Body() body: CreateProductDto,
    @User() user: UserDocument,
    @UploadedFiles()
    files: { image?: IFile[]; subImages?: IFile[] },
  ) {
    if (!files?.image?.[0]) {
      throw new BadRequestException('image is required');
    }
    return this.productService.createProduct(
      body,
      user,
      files.image[0],
      files.subImages,
    );
  }
  @UseInterceptors(CustomCacheInterceptor)
  @TTL(20)
  @Get('allProducts')
  findAll(@Query() query: PaginationQueryDto): Promise<IPaginate<IProduct>> {
    return this.productService.findAll(query);
  }
  @UseInterceptors(CustomCacheInterceptor)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'image', maxCount: 1 },
        { name: 'subImages', maxCount: 5 },
      ],
      cloudMulter({ validation: fileFeildValidation.Image, fileSize: 5 }),
    ),
  )
  @Auth([RoleEnum.ADMIN])
  @Patch(':productId/updateProducts')
  updateProduct(
    @Param() params: UpdateParamsProductDto,
    @Body() body: UpdateProductDto,
    @User() user: UserDocument,
    @UploadedFiles()
    files: { image?: IFile[]; subImages?: IFile[] },
  ) {
    return this.productService.updateProduct(
      body,
      params,
      user,
      files?.image?.[0],
      files?.subImages,
    );
  }

  @Get(':productId')
  findOne(@Param() params: findParamsProductsDto) {
    return this.productService.findProduct(params);
  }
}
