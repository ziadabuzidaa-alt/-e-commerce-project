import { MongooseModule, Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types, UpdateQuery } from 'mongoose';
import { IProduct } from '../common/interfaces/product.interface.js';
import { generateSlug } from '../common/utils/slug.utils.js';

export type ProductDocument = HydratedDocument<Product>;

@Schema({
  timestamps: true,
  optimisticConcurrency: true,
  autoIndex: true,
  collection: 'Ecommerce-App-products',
  strict: true,
  strictQuery: true,
  toJSON: { virtuals: true, versionKey: false },
  toObject: { virtuals: true, versionKey: false },
})
export class Product implements IProduct {
  @Prop({
    type: String,
    required: true,
    trim: true,
    minLength: 2,
    maxLength: 100,
  })
  name!: string;

  @Prop({ type: String, unique: true })
  slug!: string;

  @Prop({ type: String, trim: true, minLength: 2, maxLength: 50000 })
  description?: string;

  @Prop({ type: String, required: true })
  image!: string;

  @Prop({ type: [String], default: [] })
  subImages!: string[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'User' }], default: [] })
  notifyUsers?: Types.ObjectId[];

  @Prop({ type: Number, required: true, min: 0 })
  originalPrice!: number;

  @Prop({ type: Number, default: 0, min: 0, max: 100 })
  discountPercent!: number;

  @Prop({ type: Number, required: true, min: 0 })
  salePrice!: number;

  @Prop({ type: Number, min: 0 })
  finalPrice!: number;

  @Prop({ type: Number, required: true, min: 0 })
  stock!: number;

  @Prop({ type: Number, default: 0, min: 0 })
  soldItems!: number;

  @Prop({ type: Number, default: 0, min: 0, max: 5 })
  rating!: number;

  @Prop({ type: Types.ObjectId, ref: 'Brand', required: true })
  brandId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Category', required: true })
  categoryId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  updatedBy?: Types.ObjectId;

  @Prop({ type: Date })
  deletedAt?: Date;

  @Prop({ type: Date })
  restoredAt?: Date;
}

export const ProductModelModule = MongooseModule.forFeatureAsync([
  {
    name: Product.name,
    useFactory: () => {
      const schema = SchemaFactory.createForClass(Product);

      schema.index({ brandId: 1 });
      schema.index({ categoryId: 1 });

      schema.pre('save', async function (this: ProductDocument) {
        if (this.isModified('name')) {
          this.slug = generateSlug(this.name);
        }
        if (
          this.isModified('salePrice') ||
          this.isModified('discountPercent')
        ) {
          this.finalPrice = Number(
            (
              this.salePrice -
              (this.salePrice * this.discountPercent) / 100
            ).toFixed(2),
          );
        }
      });

      schema.pre(['deleteOne', 'findOneAndDelete'], function () {
        const { force, ...query } = this.getQuery();
        this.setQuery(
          force === true ? query : { ...query, deletedAt: { $exists: true } },
        );
      });

      schema.pre(['find', 'findOne'], function () {
        const { paranoid, ...query } = this.getQuery();
        this.setQuery(
          paranoid === false
            ? query
            : { ...query, deletedAt: { $exists: false } },
        );
      });

      schema.pre(['updateOne', 'findOneAndUpdate'], function () {
        const update = this.getUpdate() as UpdateQuery<IProduct>;
        const { paranoid, ...query } = this.getQuery();

        if (update.restoredAt) {
          this.setUpdate({ ...update, $unset: { deletedAt: 1 } });
          this.setQuery({ ...query, deletedAt: { $exists: true } });
          return;
        }
        if (update.deletedAt) {
          this.setUpdate({ ...update, $unset: { restoredAt: 1 } });
        }
        this.setQuery(
          paranoid === false
            ? query
            : { ...query, deletedAt: { $exists: false } },
        );
      });

      return schema;
    },
  },
]);
