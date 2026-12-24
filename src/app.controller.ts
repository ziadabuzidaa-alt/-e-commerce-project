import { AppService } from './app.service.js';
import {
  Controller,
  Get,
  Inject,
  Req,
  Res,
  UseInterceptors,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { pipeline } from 'node:stream';
import { promisify } from 'node:util';
import { S3Service } from './common/services/s3.service.js';
import { CACHE_MANAGER, CacheInterceptor } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from './common/Interceptors/cache.interceptors.js';
import type { Cache } from 'cache-manager';

const s3WriteStream = promisify(pipeline);
// @TTL(60)
@UseInterceptors(CustomCacheInterceptor)
@Controller()
export class AppController {
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly appService: AppService,
    private readonly S3Service: S3Service,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
  @Get('uploads/*path')
  async getFile(@Req() req: Request, @Res() res: Response) {
    const { download, fileName } = req.query as {
      download?: string;
      fileName?: string;
    };
    const { path } = req.params as { path: string[] };
    const Key = path.join('/');
    const { Body, ContentType } = await this.S3Service.getAsset({ Key });
    res.setHeader('Content-Type', ContentType || 'application/octet-stream');
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    if (download === 'true') {
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${fileName || path.pop()}"`,
      );
    }

    return await s3WriteStream(Body as NodeJS.ReadableStream, res);
  }
  @Get('pre-signed/*path')
  async getFileLink(@Req() req: Request) {
    const { download, fileName } = req.query as {
      download?: string;
      fileName?: string;
    };
    const { path } = req.params as { path: string[] };
    const Key = path.join('/');

    return await this.S3Service.getAssetUrl({
      Key,
      download,
      fileName,
    });
  }
}
