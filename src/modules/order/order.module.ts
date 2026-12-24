import { Module } from '@nestjs/common';
import { OrderController } from './order.controller.js';
import { OrderService } from './order.service.js';
import { OrderModelModule } from '../../models/order.model.js';
import { CouponRepository } from '../../common/repository/coupon.repository.js';
import { productRepository } from '../../common/repository/product.repository.js';
import { CartRepository } from '../../common/repository/cart.repository.js';
import { UserRepository } from '../../common/repository/user.repository.js';
import { OrderRepository } from '../../common/repository/order.repository.js';
import { CouponModelModule } from '../../models/coupon.model.js';
import { ProductModelModule } from '../../models/product.model.js';
import { cartModel } from '../../models/cart.model.js';
import { PaymentService } from '../../payment/payment.service.js';


@Module({
  imports:[OrderModelModule,CouponModelModule,ProductModelModule,cartModel],
  controllers: [OrderController],
  providers: [OrderService,CouponRepository,productRepository,CartRepository,UserRepository,OrderRepository,PaymentService],
  exports: [OrderService],
})
export class OrderModule {}
