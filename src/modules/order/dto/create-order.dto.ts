import { Transform, Type } from 'class-transformer';
import { IsMongoId, IsNumber, IsOptional, IsPositive, IsString } from 'class-validator';

export class CreateOrderDto {
  @IsOptional()
  @IsString()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  couponCode?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  phone?: string;
}

export class OrderParamsDto {
  @IsMongoId()
  orderId!: string;
}

export class CancelOrderDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  refundAmount?: number;
}
