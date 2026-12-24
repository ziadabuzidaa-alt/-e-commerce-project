import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { CacheModule } from '@nestjs/cache-manager';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { Connection } from 'mongoose';
import { join } from 'node:path';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { ProductModule } from './modules/product/product.module.js';
import { OrderModule } from './modules/order/order.module.js';
import { CategoryModule } from './modules/category/category.module.js';
import { BrandModule } from './modules/brand/brand.module.js';
import { UserModule } from './modules/user/user.module.js';
import { SecurityModule } from './common/services/security/security.module.js';
import { CachingModule } from './common/services/caching/caching.module.js';
import { RedisModule } from './common/modules/redis.modules.js';
import { SharedModule } from './common/modules/shared.module.js';
import { S3Module } from './common/services/s3.module.js';
import { ProductResolver } from './modules/product/product.resolver.js';
import { CartModule } from './cart/cart.module.js';
import { CouponModule } from './coupon/coupon.module.js';
import { PaymentModule } from './payment/payment.module.js';
import { realtimeModule } from './modules/realtime/realtime.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env.development',
    }),

    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.get<string>('DB_URI'),
        onConnectionCreate: (connection: Connection) => {
          connection.on('connected', () =>
            console.log('DB connected successfully👌'),
          );
          connection.on('open', () => console.log('open'));
          connection.on('disconnected', () => console.log('DB disconnected'));
          connection.on('reconnected', () => console.log('DB reconnected'));
          connection.on('disconnecting', () => console.log('DB disconnecting'));
          return connection;
        },
      }),
    }),

    CacheModule.register({
      isGlobal: true,
      ttl: 15000,
    }),

    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      sortSchema: true,
      graphiql: true,
    }),
    realtimeModule,
    SharedModule,
    AuthModule,
    UserModule,
    ProductModule,
    OrderModule,
    CategoryModule,
    BrandModule,
    SecurityModule,
    CachingModule,
    RedisModule,
    S3Module,
    CartModule,
    CouponModule,
    PaymentModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
