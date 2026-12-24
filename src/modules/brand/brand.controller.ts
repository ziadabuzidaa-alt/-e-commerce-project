import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  Query,
} from '@nestjs/common';
import { BrandService } from './brand.service.js';
import { CreateBrandDto } from './dto/create-brand.dto.js';
import {
  UpdateBrandDto,
  UpdateParamsBrandDto,
} from './dto/update-brand.dto.js';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  cloudMulter,
  fileFeildValidation,
} from '../../common/utils/multer/local.multer.js';
import { RoleEnum } from '../../common/enums/user.enums.js';
import { Auth } from '../../common/decorators/auth.decorators.js';
import { User } from '../../common/decorators/user.decorator.js';
import { UserDocument } from '../../models/user.model.js';
import { HydratedDocument } from 'mongoose';
import { IUser } from '../../common/interfaces/user.interface.js';
import { DeleteParamsBrandDto } from './dto/delete-brand.dto.js';
import { PaginationQueryDto } from '../../common/utils/paginate.dto.js';

@Controller('brand')
export class BrandController {
  constructor(private readonly brandService: BrandService) {}
  @UseInterceptors(
    FileInterceptor(
      'attachment',
      cloudMulter({
        validation: fileFeildValidation.Image,
        fileSize: 5,
      }),
    ),
  )
  @Auth([RoleEnum.ADMIN])
  @Post('createBrand')
  createBrand(
    @Body() createBrandDto: CreateBrandDto,
    @UploadedFile(new ParseFilePipe({ fileIsRequired: true }))
    file: Express.Multer.File,
    @User() user: UserDocument & { user: HydratedDocument<IUser> },
  ) {
    return this.brandService.createBrand(createBrandDto, user, file);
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
  @Auth([RoleEnum.ADMIN])
  @Patch(':brandId')
  update(
    @Param() params: UpdateParamsBrandDto,
    @Body() updateBrandDto: UpdateBrandDto,
    @UploadedFile(new ParseFilePipe({ fileIsRequired: true }))
    file: Express.Multer.File,
    @User() user: UserDocument & { user: HydratedDocument<IUser> },
  ) {
    return this.brandService.updateBrand(params, updateBrandDto, user, file);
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
  @Auth([RoleEnum.ADMIN])
  @Delete(':brandId')
  removeBrand(@Param() params: DeleteParamsBrandDto) {
    return this.brandService.removeBrand(params);
  }

  @Get('allBrands')
  findAllBrands(@Query() query: PaginationQueryDto) {
    return this.brandService.findAllBrands(query);
  }

  @Get(':brandId')
  findOne(@Param() params: DeleteParamsBrandDto) {
    return this.brandService.findBrand(params);
  }
}
