import { Types } from 'mongoose';
import { IProduct } from './product.interface.js';
import { IUser } from './user.interface.js';

export interface IProductsCart{
  productId: Types.ObjectId | IProduct;
  quantity: number;
}
export interface ICart {
  createdBy: Types.ObjectId | IUser;
  products: IProductsCart[];
  createdAt?: Date;
  updatedAt?: Date;
}
