import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { CacheService } from '../services/caching/cache.service.js';
import { Reflector } from '@nestjs/core';
import { Observable, of, tap } from 'rxjs';
import { ttlName } from '../decorators/ttl.decorator.js';
import { personalCacheName } from '../decorators/personalCache.decorator.js';
import { IAuthReq } from '../interfaces/auth.interface.js';
import { ctxType } from '../utils/context.type.utils.js';
import { GqlExecutionContext } from '@nestjs/graphql';

@Injectable()
export class CustomCacheInterceptor implements NestInterceptor {
  constructor(
    private readonly redis: CacheService,
    private readonly reflector: Reflector,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const ttl = this.reflector.getAllAndOverride<number>(ttlName, [
      context.getHandler(),
      context.getClass(),
    ]);
    const usePersonalUser = this.reflector.getAllAndOverride<boolean>(
      personalCacheName,
      [context.getHandler(), context.getClass()],
    );

    let url!: string;
    let userId: string | undefined;

    switch (context.getType<ctxType>()) {
      case 'http': {
        const req: IAuthReq = context.switchToHttp().getRequest();
        url = req.url;
        userId = req.credentials?.user?._id?.toString();
        break;
      }
      case 'graphql':
        const ctx = GqlExecutionContext.create(context);
        url = JSON.stringify({
          key: ctx.getInfo().path.key,
          typename: ctx.getInfo().path.typename,
          args: ctx.getArgs(),
        });
        break;
      default:
        break;
    }

    const cacheKey = this.redis.getCacheKey(
      url,
      usePersonalUser ? userId : undefined,
    );
    const data = await this.redis.get(cacheKey);
    if (data) {
      return of(data);
    }
    return next.handle().pipe(
      tap(async (value) => {
        await this.redis.set({ key: cacheKey, value, ttl });
      }),
    );
  }
}
