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


export class DeleteParamsCategoryDto {
  @IsMongoId()
  @Transform(({ value }) => new Types.ObjectId(value as string))
  categoryId!: Types.ObjectId;
}