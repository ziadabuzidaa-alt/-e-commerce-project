import { Global, Module } from '@nestjs/common';
import { ProductController } from './product.controller.js';
import { ProductService } from './product.service.js';
import { ProductModelModule } from '../../models/product.model.js';
import { S3Service } from '../../common/services/s3.service.js';
import { BrandRepository } from '../../common/repository/brand.repository.js';
import { productRepository } from '../../common/repository/product.repository.js';
import { CategoryRepository } from '../../common/repository/category.respository.js';
import { BrandModelModule } from '../../models/brand.model.js';
import { CategoryModel } from '../../models/category.model.js';
import { UserModelModule } from '../../models/user.model.js';
import { ProductResolver } from './product.resolver.js';
@Global()
@Module({
  imports: [
    ProductModelModule,
    BrandModelModule,
    CategoryModel,
    UserModelModule,
  ],
  controllers: [ProductController],
  providers: [
    ProductService,
    S3Service,
    BrandRepository,
    ProductResolver,
    CategoryRepository,
    productRepository,
  ],
})
export class ProductModule {}
