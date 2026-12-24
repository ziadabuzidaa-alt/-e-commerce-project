import { Types } from 'mongoose';
import { IProductsCart } from '../../common/interfaces/cart.interface.js';
import { IProduct } from '../../common/interfaces/product.interface.js';
import { IsInt, IsMongoId } from 'class-validator';

export class CreateCartDto implements IProductsCart {
  @IsMongoId()
  productId!: Types.ObjectId | IProduct;
  @IsInt()
  quantity!: number;
}
