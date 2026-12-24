import { applyDecorators, UseGuards } from '@nestjs/common';
import { TokenTypeEnum } from '../enums/token.enums.js';
import { RoleEnum } from '../enums/user.enums.js';
import { Token } from './token.decorator.js';
import { Role } from './authorization.decorator.js';
import { AuthenticationGuard } from '../guard/auth.guard.js';
import { AuthorizationGuard } from '../guard/authorization.guard.js';

export const Auth = (
  roles: RoleEnum[],
  type: TokenTypeEnum = TokenTypeEnum.ACCESS,
) => {
  return applyDecorators(
    Token(type),
    Role(roles),
    UseGuards(AuthenticationGuard, AuthorizationGuard),
  );
};
