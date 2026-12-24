import { Global, Module } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRepository } from '../repository/user.repository.js';
import { UserModelModule } from '../../models/user.model.js';
import { EmailService } from '../services/email/email.service.js';
import { SecurityService } from '../services/security/security.service.js';
import { CacheService } from '../services/caching/cache.service.js';
import { TokenService } from '../services/security/token.service.js';
import { S3Service } from '../services/s3.service.js';
import { ConfigService } from '@nestjs/config';

@Global()
@Module({
  imports: [UserModelModule],
  providers: [
    UserRepository,
    EmailService,
    SecurityService,
    CacheService,
    JwtService,
    TokenService,
    S3Service,
  ],
  exports: [
    S3Service,
    UserModelModule,
    UserRepository,
    EmailService,
    SecurityService,
    CacheService,
    JwtService,
    TokenService,
  ],
})
export class SharedModule {}
