import {
  IsNotEmpty,
  IsNumber,
  IsString,
  max,
  MaxLength,
  min,
  MinLength,
} from 'class-validator';
import { IBrand } from '../../../common/interfaces/brand.interface.js';

export class CreateBrandDto implements Partial<IBrand> {
  @MinLength(3)
  @MaxLength(50)
  @IsString()
  @IsNotEmpty()
  name!: string;
  @IsNotEmpty()
  @IsNumber()
  price!: number | undefined;
}
