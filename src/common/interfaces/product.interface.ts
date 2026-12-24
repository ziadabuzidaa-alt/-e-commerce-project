import { Types } from 'mongoose';
import { IUser } from './user.interface.js';
import { IBrand } from './brand.interface.js';
import { ICategory } from './category.interface.js';

export interface IProduct {
  name: string;
  slug: string;
  description?: string;
  image: string;
  subImages: string[];
  originalPrice?: number;
  discountPercent?: number;
  salePrice?: number;
  finalPrice?: number;
  stock?: number;
  soldItems: number;
  rating: number;
  notifyUsers?: Types.ObjectId[];
  brandId: Types.ObjectId | IBrand;
  categoryId: Types.ObjectId | ICategory;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
  restoredAt?: Date;
  updatedBy?: Types.ObjectId | IUser;
  createdBy: Types.ObjectId | IUser;
}
