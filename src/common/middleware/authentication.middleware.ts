import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import type { Request, Response, NextFunction } from 'express';
import { TokenTypeEnum } from '../enums/token.enums.js';
import { TokenService } from '../services/security/token.service.js';
import { HydratedDocument } from 'mongoose';
import { IUser } from '../interfaces/user.interface.js';
import { JwtPayload } from 'jsonwebtoken';
export type AuthRequest = Request & {
  user: HydratedDocument<IUser>;
  decoded: JwtPayload;
  tokenType?: TokenTypeEnum;
};
export const preAuthMiddleware = (
  req: Request & { tokenType: TokenTypeEnum },
  res: Response,
  next: NextFunction,
) => {
  if (!req.headers['authorization']) {
    return res.status(401).json({ message: 'missing authorization' });
  }
  next();
};

@Injectable()
export class AuthenticationMiddleware implements NestMiddleware {
  constructor(private readonly tokenService: TokenService) {}

  async use(req: AuthRequest, res: Response, next: NextFunction) {
    const [key, token] = (req.headers['authorization'] ?? '').split(' ');
    if (key !== 'Bearer' || !token) {
      throw new UnauthorizedException('Invalid authorization format');
    }

    const { user, decoded } = await this.tokenService.decodeToken({
      token,
      tokenType: req.tokenType ?? TokenTypeEnum.ACCESS,
    });

    req.user = user;
    req.decoded = decoded;
    next();
  }
}
