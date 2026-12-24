import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleEnum } from '../enums/user.enums.js';
import { IAuthReq } from '../interfaces/auth.interface.js';
import { IUser } from '../interfaces/user.interface.js';
import { roleName } from '../decorators/authorization.decorator.js';
import { ctxType } from '../utils/context.type.utils.js';
import { GqlExecutionContext } from '@nestjs/graphql';

@Injectable()
export class AuthorizationGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const roles: RoleEnum[] =
      this.reflector.getAllAndOverride<RoleEnum[]>(roleName, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];
    let user!: IUser;
    switch (context.getType<ctxType>()) {
      case 'http':
        user = (context.switchToHttp().getRequest() as IAuthReq).credentials
          .user;
        break;
      case 'graphql':
        user = (
          GqlExecutionContext.create(context).getContext().req as IAuthReq
        ).credentials.user;
      default:
        break;
    }
    if (!user) {
      throw new ForbiddenException('User not found in request');
    }

    if (!roles.length) {
      return true;
    }

    if (!roles.includes(user.role)) {
      throw new ForbiddenException('Not authorized to access this route');
    }

    return true;
  }
}
