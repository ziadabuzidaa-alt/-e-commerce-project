import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
  forwardRef,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { JwtPayload, SignOptions } from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import type { Types } from 'mongoose';
import { CacheService } from '../caching/cache.service.js';
import { UserRepository } from '../../repository/user.repository.js';
import { RoleEnum } from '../../enums/user.enums.js';
import { TokenTypeEnum } from '../../enums/token.enums.js';
import type { UserDocument } from '../../../models/user.model.js';

@Injectable()
export class TokenService {
  private ACCESS_TOKEN_EXPIRES_IN: number;
  private REFRESH_TOKEN_EXPIRES_IN: number;
  private SYSTEM_ACCESS_TOKEN_SIGNATURE: string;
  private SYSTEM_REFRESH_TOKEN_SIGNATURE: string;
  private USER_ACCESS_TOKEN_SIGNATURE: string;
  private USER_REFRESH_TOKEN_SIGNATURE: string;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly redis: CacheService,
    @Inject(forwardRef(() => UserRepository))
    private readonly userRepository: UserRepository,
  ) {
    this.ACCESS_TOKEN_EXPIRES_IN = Number(
      this.configService.get('ACCESS_TOKEN_EXPIRES_IN'),
    );
    this.REFRESH_TOKEN_EXPIRES_IN = Number(
      this.configService.get('REFRESH_TOKEN_EXPIRES_IN'),
    );
    this.SYSTEM_ACCESS_TOKEN_SIGNATURE = this.configService.get(
      'SYSTEM_ACCESS_TOKEN_SECRET_KEY',
    ) as string;
    this.SYSTEM_REFRESH_TOKEN_SIGNATURE = this.configService.get(
      'SYSTEM_REFRESH_TOKEN_SECRET_KEY',
    ) as string;
    this.USER_ACCESS_TOKEN_SIGNATURE = this.configService.get(
      'ACCESS_TOKEN_SECRET_KEY',
    ) as string;
    this.USER_REFRESH_TOKEN_SIGNATURE = this.configService.get(
      'REFRESH_TOKEN_SECRET_KEY',
    ) as string;
  }

  async sign({
    payload,
    secret = this.USER_ACCESS_TOKEN_SIGNATURE,
    options,
  }: {
    payload: object;
    secret?: string;
    options?: SignOptions;
  }): Promise<string> {
    return await this.jwtService.signAsync(payload, {
      secret,
      ...options,
    } as any);
  }

  async verify({
    token,
    secret = this.USER_ACCESS_TOKEN_SIGNATURE,
  }: {
    token: string;
    secret?: string;
  }): Promise<JwtPayload> {
    try {
      return (await this.jwtService.verifyAsync(token, {
        secret,
      })) as JwtPayload;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  async detectSignatureLevel(role: RoleEnum): Promise<{
    accessSignature: string;
    refreshSignature: string;
  }> {
    let signatures: { accessSignature: string; refreshSignature: string };
    switch (role) {
      case RoleEnum.ADMIN:
        signatures = {
          accessSignature: this.SYSTEM_ACCESS_TOKEN_SIGNATURE,
          refreshSignature: this.SYSTEM_REFRESH_TOKEN_SIGNATURE,
        };
        break;
      default:
        signatures = {
          accessSignature: this.USER_ACCESS_TOKEN_SIGNATURE,
          refreshSignature: this.USER_REFRESH_TOKEN_SIGNATURE,
        };
        break;
    }
    return signatures;
  }

  async getSignature(
    tokenType: TokenTypeEnum = TokenTypeEnum.ACCESS,
    role: RoleEnum,
  ): Promise<string> {
    const signatures = await this.detectSignatureLevel(role);
    return tokenType === TokenTypeEnum.REFRESH
      ? signatures.refreshSignature
      : signatures.accessSignature;
  }

  async decodeToken({
    token,
    tokenType = TokenTypeEnum.ACCESS,
  }: {
    token: string;
    tokenType?: TokenTypeEnum;
  }): Promise<{ user: UserDocument; decoded: JwtPayload }> {
    const decoded = this.jwtService.decode<JwtPayload>(token);
    if (!decoded?.aud?.length || !Array.isArray(decoded.aud)) {
      throw new BadRequestException('Missing token audience');
    }

    const [tokenApproach, signatureLevel] = decoded.aud;
    if (tokenApproach === undefined || signatureLevel === undefined) {
      throw new BadRequestException('Missing token audience');
    }
    if (tokenType !== (tokenApproach as unknown as TokenTypeEnum)) {
      throw new BadRequestException(
        `Invalid token approach only ${tokenType} allowed for this endpoint`,
      );
    }

    const secret = await this.getSignature(
      tokenApproach as unknown as TokenTypeEnum,
      Number(signatureLevel) as RoleEnum,
    );
    const verifiedData = await this.verify({ token, secret });
    if (!verifiedData?.sub) {
      throw new BadRequestException('Invalid token payload');
    }

    if (
      decoded.jti &&
      (await this.redis.get(
        this.redis.revokeTokenKey({
          userId: verifiedData.sub,
          jti: decoded.jti,
        }),
      ))
    ) {
      throw new UnauthorizedException('Invalid login session');
    }

    const user = await this.userRepository.findOne({
      filter: { _id: verifiedData.sub },
    });
    if (!user) {
      throw new NotFoundException('Not register account');
    }

    if (
      user.changeCredientialsTime &&
      user.changeCredientialsTime.getTime() >= (decoded.iat ?? 0) * 1000
    ) {
      throw new UnauthorizedException('Invalid login session');
    }

    return { user, decoded };
  }

  async createLoginCredentials(
    user: UserDocument,
    issuer: string,
  ): Promise<{ access_token: string; refresh_token: string }> {
    const { accessSignature, refreshSignature } =
      await this.detectSignatureLevel(user.role as RoleEnum);
    const jwtid = randomUUID();

    const access_token = await this.sign({
      payload: { sub: user._id },
      secret: accessSignature,
      options: {
        issuer,
        audience: [
          TokenTypeEnum.ACCESS as unknown as string,
          user.role as unknown as string,
        ],
        expiresIn: this.ACCESS_TOKEN_EXPIRES_IN,
        jwtid,
      },
    });

    const refresh_token = await this.sign({
      payload: { sub: user._id },
      secret: refreshSignature,
      options: {
        issuer,
        audience: [
          TokenTypeEnum.REFRESH as unknown as string,
          user.role as unknown as string,
        ],
        expiresIn: this.REFRESH_TOKEN_EXPIRES_IN,
        jwtid,
      },
    });

    return { access_token, refresh_token };
  }

  async createRevokeToken({
    userId,
    jti,
    ttl,
  }: {
    userId: Types.ObjectId | string;
    jti: string;
    ttl: number;
  }): Promise<void> {
    await this.redis.set({
      key: this.redis.revokeTokenKey({ userId, jti }),
      value: jti,
      ttl,
    });
  }
}
