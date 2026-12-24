import {
  MongooseModule,
  Prop,
  raw,
  Schema,
  SchemaFactory,
} from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { IOrder, IOrderProduct } from '../common/interfaces/order.interface.js';
import { OrderStatusEnum } from '../common/enums/order.enums.js';

export type OrderDocument = HydratedDocument<Order>;

@Schema({
  timestamps: true,
  optimisticConcurrency: true,
  autoIndex: true,
  collection: 'Ecommerce-App-orders',
  strict: true,
  strictQuery: true,
  toJSON: { virtuals: true, versionKey: false },
  toObject: { virtuals: true, versionKey: false },
})
export class Order implements IOrder {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy!: Types.ObjectId;

  @Prop([
    raw({
      productId: { type: Types.ObjectId, ref: 'Product', required: true },
      quantity: { type: Number, min: 1, required: true },
      unitPrice: { type: Number, min: 0, required: true },
      subtotal: { type: Number, min: 0, required: true },
    }),
  ])
  products!: IOrderProduct[];

  @Prop({
    type: String,
    enum: OrderStatusEnum,
    default: OrderStatusEnum.PENDING,
  })
  status!: OrderStatusEnum;

  @Prop({ type: Number, min: 0, required: true })
  subtotal!: number;

  @Prop({ type: Types.ObjectId, ref: 'Coupon' })
  couponId?: Types.ObjectId;

  @Prop({ type: Number, min: 0, default: 0 })
  discount!: number;

  @Prop({ type: Number, min: 0, required: true })
  total!: number;

  @Prop({ type: String, trim: true })
  address?: string;

  @Prop({ type: String, trim: true })
  phone?: string;

  @Prop({ type: Date })
  confirmedAt?: Date;

  @Prop({ type: Date })
  cancelledAt?: Date;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  updatedBy?: Types.ObjectId;
  @Prop({ type: String })
  checkoutSessionId?: string;

  @Prop({ type: String })
  paymentIntentId?: string;

  @Prop({ type: Date })
  paidAt?: Date;
  @Prop({ type: String })
  refundId?: string;

  @Prop({ type: Date })
  refundedAt?: Date;

  @Prop({ type: Number, min: 0 })
  refundedAmount?: number;
}

export const OrderSchema = SchemaFactory.createForClass(Order);
OrderSchema.index({ createdBy: 1, status: 1 });

export const OrderModelModule = MongooseModule.forFeature([
  { name: Order.name, schema: OrderSchema },
]);
