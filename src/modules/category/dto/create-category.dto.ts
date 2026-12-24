import {
  ArrayUnique,
  IsArray,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Types } from 'mongoose';

import { Transform } from 'class-transformer';

export class CreateCategoryDto {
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
}
