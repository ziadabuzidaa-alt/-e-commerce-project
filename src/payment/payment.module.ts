import { forwardRef, Module } from '@nestjs/common';
import { OrderModule } from '../modules/order/order.module.js';
import { OrderModelModule } from '../models/order.model.js';
import { ProductModelModule } from '../models/product.model.js';
import { S3Module } from '../common/services/s3.module.js';
import { PaymentController } from './payment.controller.js';
import { PaymentService } from './payment.service.js';
import { OrderRepository } from '../common/repository/order.repository.js';
import { productRepository } from '../common/repository/product.repository.js';
import { OrderService } from '../modules/order/order.service.js';

@Module({
  imports: [
    forwardRef(() => OrderModule),
    OrderModelModule,
    ProductModelModule,
    S3Module,
  ],
  controllers: [PaymentController],
  providers: [PaymentService, OrderRepository, productRepository],
})
export class PaymentModule {}
