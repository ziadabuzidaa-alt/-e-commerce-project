import {
  MongooseModule,
  Prop,
  Schema,
  SchemaFactory,
  Virtual,
} from '@nestjs/mongoose';
import { HydratedDocument, UpdateQuery } from 'mongoose';
import { IUser } from '../common/interfaces/user.interface.js';
import {
  GenderEnum,
  langEnums,
  ProviderEnum,
  RoleEnum,
} from '../common/enums/user.enums.js';
import { SecurityModule } from '../common/services/security/security.module.js';
import { SecurityService } from '../common/services/security/security.service.js';

export type UserDocument = HydratedDocument<User>;

@Schema({
  timestamps: true,
  optimisticConcurrency: true,
  autoIndex: true,
  collection: 'Ecommerce-App-users',
  strict: true,
  strictQuery: true,
  toJSON: { virtuals: true, versionKey: false },
  toObject: { virtuals: true, versionKey: false },
})
export class User implements IUser {
  @Prop({ type: String, required: true, trim: true })
  firstName!: string;

  @Prop({ type: String, enum: langEnums })
  lang: langEnums;

  @Prop({ type: String, required: true, trim: true })
  lastName!: string;

  @Virtual({
    set: function (this: UserDocument, value: string) {
      const [firstName, lastName] = value.split(' ');
      this.firstName = firstName;
      this.lastName = lastName;
    },
    get: function (this: UserDocument) {
      return `${this.firstName} ${this.lastName}`;
    },
  })
  username!: string;

  @Prop({ type: String, required: true, trim: true, unique: true })
  email!: string;

  @Prop({
    type: String,
    trim: true,
    required: function (this: { provider: ProviderEnum }) {
      return this.provider === ProviderEnum.SYSTEM;
    },
  })
  password!: string;

  @Prop({ type: String })
  phone?: string;
  @Prop({ type: String })
  profileImage?: string;
  @Prop({ type: [String] })
  coverImages?: string[];

  @Prop({ type: Date })
  DOB?: Date;

  @Prop({ type: Date })
  deletedAt?: Date;

  @Prop({ type: Date })
  restoredAt?: Date;

  @Prop({ type: Date })
  confirmEmail?: Date;
  @Prop({ type: Date })
  changeCredientialsTime?: Date;

  @Prop({ type: Number, enum: GenderEnum, default: GenderEnum.MALE })
  gender!: GenderEnum;

  @Prop({ type: Number, enum: ProviderEnum, default: ProviderEnum.SYSTEM })
  provider!: ProviderEnum;

  @Prop({ type: Number, enum: RoleEnum, default: RoleEnum.USER })
  role!: RoleEnum;
}

export const UserModelModule = MongooseModule.forFeatureAsync([
  {
    name: User.name,
    imports: [SecurityModule],
    inject: [SecurityService],
    useFactory: (securityService: SecurityService) => {
      const schema = SchemaFactory.createForClass(User);

      schema.pre(
        'save',
        async function (this: HydratedDocument<IUser> & { wasNew: boolean }) {
          this.wasNew = this.isNew;
          if (this.password && this.isModified('password')) {
            this.password = await securityService.generateHash({
              plaintext: this.password,
            });
          }
          if (this.phone && this.isModified('phone')) {
            this.phone = securityService.generateEncryption(this.phone);
          }
        },
      );

      schema.post('save', function () {
        console.log(this.modifiedPaths());
        console.log('Post Save', this);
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
        const update = this.getUpdate() as UpdateQuery<IUser>;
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
