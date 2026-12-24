import { GenderEnum, ProviderEnum, RoleEnum } from '../enums/user.enums.js';
export interface IUser {
  lang: string;
  firstName: string;
  lastName: string;
  username?: string;
  email: string;
  gallery?: string[];
  password: string;
  phone?: string;
  profileImage?: string;
  coverImages?: string[];
  changeCredientialsTime?: Date;
  DOB?: Date;
  gender: GenderEnum;
  role: RoleEnum;
  provider: ProviderEnum;
  confirmEmail?: Date;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
  restoredAt?: Date;
}
