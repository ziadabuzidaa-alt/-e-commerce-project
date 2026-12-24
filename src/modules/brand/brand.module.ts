import { Module } from '@nestjs/common';
import { BrandController } from './brand.controller.js';
import { BrandService } from './brand.service.js';
import { BrandRepository } from '../../common/repository/brand.repository.js';
import { S3Service } from '../../common/services/s3.service.js';
import { BrandModelModule } from '../../models/brand.model.js';
import { S3Module } from '../../common/services/s3.module.js';

@Module({
  imports: [BrandModelModule, S3Module],
  controllers: [BrandController],
  providers: [BrandService, BrandRepository, S3Service],
})
export class BrandModule {}
