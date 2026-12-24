import { PartialType } from '@nestjs/mapped-types';
import { CreateProductDto } from './create-product.dto.js';
import {
  ArrayUnique,
  IsArray,
  IsInt,
  IsMongoId,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { Types } from 'mongoose';

export class UpdateProductDto {
  @IsOptional()
  @MinLength(2)
  @MaxLength(100)
  @IsString()
  name?: string;
  @IsOptional()
  @MinLength(2)
  @MaxLength(100)
  @IsString()
  description?: string;
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsPositive()
  salePrice?: number;
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsPositive()
  originalPrice?: number;
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @Min(0)
  @Max(100)
  discountPercent?: number;
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(0)
  stock?: number;
  @IsOptional()
  @IsMongoId()
  brandId?: Types.ObjectId;
  @IsOptional()
  @IsMongoId()
  categoryId?: Types.ObjectId;
  @IsOptional()
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  removeSubImages?: string[];
}

export class UpdateParamsProductDto {
  @IsMongoId()
  productId!: Types.ObjectId;
}
