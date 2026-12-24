import { Types } from 'mongoose';
import { IUser } from './user.interface.js';
import { IBrand } from './brand.interface.js';

export interface ICategory {
  name: string | undefined;
  image: string;
  slug: string | undefined;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
  restoredAt?: Date;
  updatedBy: Types.ObjectId | IUser;
  createdBy: Types.ObjectId | IUser;
  brandsIds: Types.ObjectId[] | IBrand[];
}
