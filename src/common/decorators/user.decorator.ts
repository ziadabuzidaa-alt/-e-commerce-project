import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserDocument } from '../../models/user.model.js';
import { IAuthReq } from '../interfaces/auth.interface.js';
import { IUser } from '../interfaces/user.interface.js';
import { ctxType } from '../utils/context.type.utils.js';
import { GqlExecutionContext } from '@nestjs/graphql';

export const User = createParamDecorator(
  (data: keyof IUser | undefined, context: ExecutionContext) => {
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
        break;
      default:
        break;
    }

    return data ? user?.[data] : user;
  },
);
