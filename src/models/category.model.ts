import { MongooseModule, Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types, UpdateQuery } from 'mongoose';
import { generateSlug } from '../common/utils/slug.utils.js';
import { ICategory } from '../common/interfaces/category.interface.js';

export type CategoryDocument = HydratedDocument<Category>;

@Schema({
  timestamps: true,
  optimisticConcurrency: true,
  autoIndex: true,
  collection: 'Ecommerce-App-categories',
  strict: true,
  strictQuery: true,
  toJSON: { virtuals: true, versionKey: false },
  toObject: { virtuals: true, versionKey: false },
})
export class Category implements ICategory {
  @Prop({
    type: String,
    required: true,
    trim: true,
    minLength: 3,
    maxLength: 50,
  })
  name!: string;

  @Prop({ type: String, required: true })
  image!: string;
  @Prop({ type: String, unique: true })
  slug!: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  updatedBy!: Types.ObjectId;
  @Prop({ type: [{ type: Types.ObjectId, ref: 'Brand' }], default: [] })
  brandsIds!: Types.ObjectId[];

  @Prop({ type: Date })
  createdAt?: Date;

  @Prop({ type: Date })
  updatedAt?: Date;

  @Prop({ type: Date })
  deletedAt?: Date;

  @Prop({ type: Date })
  restoredAt?: Date;
}

export const CategoryModel = MongooseModule.forFeatureAsync([
  {
    name: Category.name,
    useFactory: () => {
      const schema = SchemaFactory.createForClass(Category);

      schema.pre('save', async function (this: CategoryDocument) {
        if (this.isModified('name')) {
          this.slug = generateSlug(this.name);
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
        const update = this.getUpdate() as UpdateQuery<ICategory>;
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
