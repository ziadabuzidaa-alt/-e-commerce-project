import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Req,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  UploadedFiles,
} from '@nestjs/common';
import { UserService } from './user.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { HydratedDocument } from 'mongoose';
import { IUser } from '../../common/interfaces/user.interface.js';
import { IAuthReq } from '../../common/interfaces/auth.interface.js';
import { Auth } from '../../common/decorators/auth.decorators.js';
import { RoleEnum } from '../../common/enums/user.enums.js';
import { TokenTypeEnum } from '../../common/enums/token.enums.js';
import { User } from '../../common/decorators/user.decorator.js';
import { UserDocument } from '../../models/user.model.js';
import type { Request } from 'express';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import {
  cloudMulter,
  fileFeildValidation,
  localMulter,
} from '../../common/utils/multer/local.multer.js';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Auth([RoleEnum.USER])
  @Get('profile')
  profile(@User() user: UserDocument & { user: HydratedDocument<IUser> }) {
    return user;
  }
  @UseInterceptors(
    FileInterceptor(
      'attachment',
      cloudMulter({
        validation: fileFeildValidation.Image,
        fileSize: 5,
      }),
    ),
  )
  @Auth([RoleEnum.USER])
  @Patch('profileImage')
  async profileImage(
    @UploadedFile(new ParseFilePipe({ fileIsRequired: true }))
    file: Express.Multer.File,
    @User() user: UserDocument & { user: HydratedDocument<IUser> },
  ) {
    return await this.userService.profileImage(file, user);
  }
  @UseInterceptors(
    FilesInterceptor(
      'attachments',
      3,
      cloudMulter({
        validation: fileFeildValidation.Image,
        fileSize: 5,
      }),
    ),
  )
  @Auth([RoleEnum.USER])
  @Patch('profileCoverImage')
  async profileCoverImage(
    @UploadedFiles(new ParseFilePipe({ fileIsRequired: true }))
    files: Express.Multer.File[],
    @User() user: UserDocument & { user: HydratedDocument<IUser> },
  ) {
    return await this.userService.coverImages(files, user);
  }
}
