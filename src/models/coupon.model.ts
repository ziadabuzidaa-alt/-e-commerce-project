import {
  MongooseModule,
  Prop,
  raw,
  Schema,
  SchemaFactory,
} from '@nestjs/mongoose';
import { HydratedDocument, Types, UpdateQuery } from 'mongoose';
import {
  ICoupon,
  ICouponUsage,
} from '../common/interfaces/coupon.interface.js';
import { CouponTypeEnum } from '../common/enums/copon.enums.js';

export type CouponDocument = HydratedDocument<Coupon>;

@Schema({
  timestamps: true,
  optimisticConcurrency: true,
  autoIndex: true,
  collection: 'Ecommerce-App-coupons',
  strict: true,
  strictQuery: true,
  toJSON: { virtuals: true, versionKey: false },
  toObject: { virtuals: true, versionKey: false },
})
export class Coupon implements ICoupon {
  @Prop({
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true,
    minLength: 3,
    maxLength: 30,
  })
  code!: string;

  @Prop({ type: String, enum: CouponTypeEnum, required: true })
  type!: CouponTypeEnum;

  @Prop({ type: Number, required: true, min: 1 })
  value!: number;

  @Prop({ type: Number, min: 1 })
  maxDiscount?: number;

  @Prop({ type: Number, min: 0 })
  minOrderAmount?: number;

  @Prop({ type: Date, required: true })
  startDate!: Date;

  @Prop({ type: Date, required: true })
  endDate!: Date;

  @Prop({ type: Number, min: 1 })
  usageLimit?: number;

  @Prop({ type: Number, default: 0, min: 0 })
  usedCount!: number;

  @Prop([
    raw({
      userId: { type: Types.ObjectId, ref: 'User', required: true },
      usedCount: { type: Number, default: 1, min: 1 },
    }),
  ])
  usedBy!: ICouponUsage[];

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  updatedBy?: Types.ObjectId;

  @Prop({ type: Date })
  deletedAt?: Date;

  @Prop({ type: Date })
  restoredAt?: Date;
}

export const CouponModelModule = MongooseModule.forFeatureAsync([
  {
    name: Coupon.name,
    useFactory: () => {
      const schema = SchemaFactory.createForClass(Coupon);

      schema.index({ endDate: 1 });

      schema.pre('validate', function (this: CouponDocument) {
        if (this.endDate <= this.startDate) {
          this.invalidate('endDate', 'endDate must be after startDate');
        }
        if (this.type === CouponTypeEnum.PERCENTAGE && this.value > 100) {
          this.invalidate('value', 'Percentage value cannot exceed 100');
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
        const update = this.getUpdate() as UpdateQuery<ICoupon>;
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
