import { Types } from 'mongoose';
import { IUser } from './user.interface.js';

export interface IBrand {
  name: string | undefined;
  image: string;
  price: number;
  slug: string | undefined;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
  restoredAt?: Date;
  updatedBy: Types.ObjectId | IUser;
  createdBy: Types.ObjectId | IUser;
}
