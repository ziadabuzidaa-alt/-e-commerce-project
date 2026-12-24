import { PartialType } from '@nestjs/mapped-types';
import { CreateCategoryDto } from './create-category.dto.js';
import {
  ArrayUnique,
  IsArray,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Types } from 'mongoose';
import { Transform } from 'class-transformer';

export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {
  @MinLength(3)
  @MaxLength(50)
  @IsString()
  @IsNotEmpty()
  name!: string;
  @IsOptional()
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  @IsArray()
  @ArrayUnique()
  @IsMongoId({ each: true })
  brandsIds?: Types.ObjectId[];
  @MinLength(3)
  @MaxLength(50)
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  @IsArray()
  @ArrayUnique()
  @IsMongoId({ each: true })
  removeBrandIds?: Types.ObjectId[];
}
export class UpdateParamsCategoryDto {
  @IsMongoId()
  @Transform(({ value }) => new Types.ObjectId(value as string))
  categoryId!: Types.ObjectId;
}