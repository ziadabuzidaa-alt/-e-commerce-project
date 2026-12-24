import { Transform } from 'class-transformer';
import {
  isInt,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Types } from 'mongoose';
import { IProduct } from '../../../common/interfaces/product.interface.js';
import { IsGte } from '../../../common/decorators/GTE.decorator.js';
import { Field, InputType, Int, ObjectType } from '@nestjs/graphql';

export class CreateProductDto implements Partial<IProduct> {
  @MaxLength(100)
  @MinLength(2)
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @MaxLength(50000)
  @MinLength(2)
  @IsString()
  description!: string;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(0)
  stock!: number;

  @Transform(({ value }) => Number(value))
  @IsPositive()
  finalPrice?: number;
  @Transform(({ value }) => Number(value))
  @IsPositive()
  @IsGte(['originalPrice'])
  salePrice!: number;
  @Transform(({ value }) => Number(value))
  @IsPositive()
  originalPrice!: number;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @Min(0)
  @Max(100)
  discountPercent?: number;

  @IsMongoId()
  brandId!: Types.ObjectId;

  @IsMongoId()
  categoryId!: Types.ObjectId;
}


export class findParamsProductsDto {
  @IsMongoId()
  productId: string | Types.ObjectId;
}
