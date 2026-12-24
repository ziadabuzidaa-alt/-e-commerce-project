import { IsMongoId } from 'class-validator';
import { Types } from 'mongoose';

export class DeleteParamsBrandDto {
  @IsMongoId()
  brandId: string | Types.ObjectId;
}
