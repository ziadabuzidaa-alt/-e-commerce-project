import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsInt,
  IsMongoId,
  IsOptional,
  Min,
  ValidateNested,
} from 'class-validator';
import { Types } from 'mongoose';

export class removeItemsFromCart {
  @IsMongoId({ each: true })
  @IsArray()
  @ArrayUnique()
  productIds: Types.ObjectId[];
}

export class UpdateItemQuantity {
  @IsMongoId()
  productId: Types.ObjectId;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity: number;
}

export class UpdateCartDto {
  @IsOptional()
  @IsMongoId({ each: true })
  @IsArray()
  @ArrayUnique()
  productIds?: Types.ObjectId[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateItemQuantity)
  products?: UpdateItemQuantity[];
}
