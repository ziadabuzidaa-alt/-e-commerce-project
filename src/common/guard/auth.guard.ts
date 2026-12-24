import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TokenService } from '../services/security/token.service.js';
import { TokenTypeEnum } from '../enums/token.enums.js';
import { IAuthReq } from '../interfaces/auth.interface.js';
import type { ctxType } from '../utils/context.type.utils.js';
import { GqlExecutionContext } from '@nestjs/graphql';

@Injectable()
export class AuthenticationGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokenService: TokenService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const tokenType =
      this.reflector.getAllAndOverride<TokenTypeEnum>('tokenType', [
        context.getHandler(),
        context.getClass(),
      ]) ?? TokenTypeEnum.ACCESS;

    let req!: IAuthReq;
    let authorization!: string;

    switch (context.getType<ctxType>()) {
      case 'http':
        req = context.switchToHttp().getRequest<IAuthReq>();
        authorization = req.headers['authorization'] as string;
        break;
      case 'ws':
        req = context.switchToWs().getClient().handshake as IAuthReq;
        authorization = req.headers['authorization'] as string;
        break;
      case 'graphql':
        req = GqlExecutionContext.create(context).getContext().req;
        authorization = req.headers['authorization'] as string;
        break;
      default:
        break;
    }

    const [key, credential] = authorization?.split(' ') || [];
    if (!key || !credential) {
      throw new UnauthorizedException('Missing authorization');
    }

    switch (key) {
      case 'Basic': {
        const [username, password] = Buffer.from(credential, 'base64')
          .toString()
          .split(':');
        break;
      }
      default:
        req.credentials = await this.tokenService.decodeToken({
          token: credential,
          tokenType,
        });
        break;
    }
    return true;
  }
}
