import { Module } from '@nestjs/common';
import { CategoryController } from './category.controller.js';
import { CategoryService } from './category.service.js';
import { S3Service } from '../../common/services/s3.service.js';
import { BrandRepository } from '../../common/repository/brand.repository.js';
import { CategoryRepository } from '../../common/repository/category.respository.js';
import { BrandModelModule } from '../../models/brand.model.js';
import { CategoryModel } from '../../models/category.model.js';

@Module({
  imports: [CategoryModel, BrandModelModule],
  controllers: [CategoryController],
  providers: [CategoryService, S3Service, BrandRepository, CategoryRepository],
})
export class CategoryModule {}
