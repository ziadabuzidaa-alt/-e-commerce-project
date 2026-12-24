import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TokenService } from './token.service.js';
import { UserRepository } from '../../repository/user.repository.js';
import { UserModelModule } from '../../../models/user.model.js';
import { CachingModule } from '../caching/caching.module.js';

@Module({
  imports: [JwtModule.register({}), UserModelModule, CachingModule],
  providers: [TokenService, UserRepository],
  exports: [TokenService],
})
export class TokenModule {}
