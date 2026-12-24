import {
  MongooseModule,
  Prop,
  raw,
  Schema,
  SchemaFactory,
} from '@nestjs/mongoose';
import { HydratedDocument, Types, UpdateQuery } from 'mongoose';
import { ICart, IProductsCart } from '../common/interfaces/cart.interface.js';
import { IUser } from '../common/interfaces/user.interface.js';

export type CartDocument = HydratedDocument<Cart>;

@Schema({
  timestamps: true,
  optimisticConcurrency: true,
  autoIndex: true,
  collection: 'Ecommerce-App-Cart',
  strict: true,
  strictQuery: true,
  toJSON: { virtuals: true, versionKey: false },
  toObject: { virtuals: true, versionKey: false },
})
export class Cart implements ICart {
  @Prop([
    raw({
      productId: { type: Types.ObjectId, ref: 'Product', required: true },
      quantity: { type: Number, min: 1, required: true },
    }),
  ])
  products!: IProductsCart[];
  @Prop({ type: Types.ObjectId, ref: 'User', unique: true, required: true })
  createdBy!: Types.ObjectId | IUser;
  @Prop({ type: Date })
  createdAt?: Date;
  @Prop({ type: Date })
  updatedAt?: Date;
}


export const CartSchema = SchemaFactory.createForClass(Cart);
export const cartModel = MongooseModule.forFeature([
  { name: Cart.name, schema: CartSchema },
]);
