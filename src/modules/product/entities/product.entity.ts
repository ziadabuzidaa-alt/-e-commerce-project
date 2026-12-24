import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';
import { IProduct } from '../../../common/interfaces/product.interface.js';
import { Types } from 'mongoose';
import { IBrand } from '../../../common/interfaces/brand.interface.js';
import { ICategory } from '../../../common/interfaces/category.interface.js';
import type { IUser } from '../../../common/interfaces/user.interface.js';
import { oneUserResponse } from '../../user/entities/user.entity.js';

@ObjectType()
export class oneProductResponse implements Partial<IProduct> {
  @Field(() => ID)
  _id!: Types.ObjectId;

  @Field(() => ID)
  brandId!: Types.ObjectId | IBrand;

  @Field(() => ID)
  categoryId!: Types.ObjectId | ICategory;

  @Field(() => Date)
  createdAt!: Date;

  @Field(() => oneUserResponse)
  createdBy!: IUser;

  @Field(() => Date, { nullable: true })
  deletedAt?: Date;

  @Field(() => String)
  description!: string;

  @Field(() => Float)
  discountPercent!: number;

  @Field(() => Float)
  finalPrice!: number;

  @Field(() => String)
  image!: string;

  @Field(() => String)
  name!: string;

  @Field(() => [ID], { nullable: true })
  notifyUsers?: Types.ObjectId[];

  @Field(() => Float)
  originalPrice!: number;

  @Field(() => Float, { nullable: true })
  rating?: number;

  @Field(() => Date, { nullable: true })
  restoredAt?: Date;

  @Field(() => Float)
  salePrice!: number;

  @Field(() => String)
  slug!: string;

  @Field(() => Int)
  soldItems!: number;

  @Field(() => Int)
  stock!: number;

  @Field(() => [String], { nullable: true })
  subImages?: string[];

  @Field(() => Date)
  updatedAt!: Date;

  @Field(() => ID, { nullable: true })
  updatedBy?: Types.ObjectId | IUser;
}

@ObjectType()
export class PaginateProductResponse {
  @Field(() => [oneProductResponse])
  docs!: IProduct[];

  @Field(() => Int, { nullable: true })
  pages?: number;

  @Field(() => Int, { nullable: true })
  size?: number;
}