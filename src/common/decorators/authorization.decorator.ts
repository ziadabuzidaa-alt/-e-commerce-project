import { SetMetadata } from '@nestjs/common';
import { RoleEnum } from '../enums/user.enums.js';

export const roleName = 'Roles';

export const Role = (roles: RoleEnum[]) => {
  return SetMetadata(roleName, roles);
};
