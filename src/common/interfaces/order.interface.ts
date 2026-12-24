import { Types } from 'mongoose';
import { IUser } from './user.interface.js';
import { IProduct } from './product.interface.js';
import { ICoupon } from './coupon.interface.js';
import { OrderStatusEnum } from '../enums/order.enums.js';

export interface IOrderProduct {
  productId: Types.ObjectId | IProduct;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface IOrder {
  createdBy: Types.ObjectId | IUser;
  products: IOrderProduct[];
  status: OrderStatusEnum;
  subtotal: number;
  couponId?: Types.ObjectId | ICoupon;
  discount: number;
  total: number;
  refundId?: string;
  refundedAt?: Date;
  refundedAmount?: number;
  address?: string;
  phone?: string;
  confirmedAt?: Date;
  cancelledAt?: Date;
  updatedBy?: Types.ObjectId | IUser;
  createdAt?: Date;
  updatedAt?: Date;
  checkoutSessionId?: string;
  paymentIntentId?: string;
  paidAt?: Date;
}
