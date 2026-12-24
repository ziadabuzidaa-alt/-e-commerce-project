import { Module } from '@nestjs/common';
import { SecurityService } from './security.service.js';
import { ConfigService } from '@nestjs/config';

@Module({
  providers: [SecurityService],
  exports: [SecurityService],
})
export class SecurityModule {}
