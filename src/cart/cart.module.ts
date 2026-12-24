import { Module } from '@nestjs/common';
import { CartService } from './cart.service.js';
import { CartController } from './cart.controller.js';
import { cartModel } from '../models/cart.model.js';
import { ProductModelModule } from '../models/product.model.js';
import { UserModelModule } from '../models/user.model.js';
import { productRepository } from '../common/repository/product.repository.js';
import { UserRepository } from '../common/repository/user.repository.js';
import { CartRepository } from '../common/repository/cart.repository.js';
import { CategoryModel } from '../models/category.model.js';
import { S3Service } from '../common/services/s3.service.js';

@Module({
  imports: [cartModel, ProductModelModule, UserModelModule, CategoryModel],
  controllers: [CartController],
  providers: [
    CartService,
    productRepository,
    UserRepository,
    CartRepository,
    S3Service,
  ],
})
export class CartModule {}
