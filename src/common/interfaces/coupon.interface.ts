import { Types } from 'mongoose';
import { IUser } from './user.interface.js';
import { CouponTypeEnum } from '../enums/copon.enums.js';

export interface ICouponUsage {
  userId: Types.ObjectId | IUser;
  usedCount: number;
}

export interface ICoupon {
  code: string;
  type: CouponTypeEnum;
  value: number;
  maxDiscount?: number;
  minOrderAmount?: number;
  startDate: Date;
  endDate: Date;
  usageLimit?: number;
  usedCount: number;
  usedBy: ICouponUsage[];
  isActive: boolean;
  createdBy?: Types.ObjectId | IUser;
  updatedBy?: Types.ObjectId | IUser;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
  restoredAt?: Date;
}
