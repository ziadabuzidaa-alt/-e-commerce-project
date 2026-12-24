import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { UserController } from './user.controller.js';
import { UserService } from './user.service.js';
import { S3Service } from '../../common/services/s3.service.js';
import { UserRepository } from '../../common/repository/user.repository.js';
@Module({
  imports: [],
  controllers: [UserController],
  providers: [UserService, S3Service],
})
export class UserModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply().forRoutes({ path: 'user/*', method: RequestMethod.ALL });
  }
}
