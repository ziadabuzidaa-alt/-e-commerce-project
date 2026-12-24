import { Field, ID, ObjectType, registerEnumType } from '@nestjs/graphql';
import {
  GenderEnum,
  langEnums,
  ProviderEnum,
  RoleEnum,
} from '../../../common/enums/user.enums.js';
import { IUser } from '../../../common/interfaces/user.interface.js';
import { Types } from 'mongoose';
registerEnumType(GenderEnum, { name: 'GenderEnum' });
registerEnumType(ProviderEnum, { name: 'ProviderEnum' });
registerEnumType(RoleEnum, { name: 'RoleEnum' });
registerEnumType(langEnums, { name: 'langEnums' });
@ObjectType()
export class oneUserResponse implements Partial<IUser> {
  @Field(() => ID, { nullable: false })
  _id: Types.ObjectId;
  @Field(() => Date, { nullable: true })
  DOB?: Date | undefined;
  @Field(() => Date, { nullable: true })
  changeCredientialsTime?: Date | undefined;
  @Field(() => Date, { nullable: true })
  confirmEmail?: Date | undefined;
  @Field(() => [String], { nullable: true })
  coverImages?: string[] | undefined;
  @Field(() => Date, { nullable: false })
  createdAt!: Date;
  @Field(() => Date, { nullable: true })
  deletedAt?: Date | undefined;
  @Field(() => String, { nullable: false })
  email!: string;
  @Field(() => String, { nullable: false })
  firstName: string;
  @Field(() => [String], { nullable: true })
  gallery?: string[] | undefined;
  @Field(() => String, { nullable: true })
  gender?: GenderEnum | undefined;
  @Field(() => String, { nullable: true })
  lang?: langEnums | undefined;
  @Field(() => String, { nullable: false })
  lastName!: string;
  @Field(() => String, { nullable: false })
  password?: string;
  @Field(() => String, { nullable: true })
  phone?: string | undefined;
  @Field(() => String, { nullable: true })
  profileImage?: string | undefined;
  @Field(() => ProviderEnum, { nullable: true })
  provider?: ProviderEnum | undefined;
  @Field(() => Date, { nullable: true })
  restoredAt?: Date | undefined;
  @Field(() => RoleEnum, { nullable: true })
  role?: RoleEnum | undefined;
  @Field(() => Date, { nullable: true })
  updatedAt?: Date | undefined;
  @Field(() => String, { nullable: true })
  username?: string | undefined;
}
