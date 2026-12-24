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
import { CategoryService } from './category.service.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import {
  UpdateCategoryDto,
  UpdateParamsCategoryDto,
} from './dto/update-category.dto.js';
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
import { DeleteParamsCategoryDto } from './dto/delete-category-dto.js';
import { PaginationQueryDto } from '../../common/utils/paginate.dto.js';
import { ICategory } from '../../common/interfaces/category.interface.js';

@Controller('category')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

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
  @Post('createCategory')
  createBrand(
    @Body() createBrandDto: CreateCategoryDto,
    @UploadedFile(new ParseFilePipe({ fileIsRequired: true }))
    file: Express.Multer.File,
    @User() user: UserDocument & { user: HydratedDocument<IUser> },
  ) {
    return this.categoryService.createCategory(createBrandDto, user, file);
  }

  @Get('AllCategories')
  findAllBrands(@Query() query: PaginationQueryDto) {
    return this.categoryService.findAllCategories(query);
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
  @Patch(':categoryId')
  update(
    @Param() params: UpdateParamsCategoryDto,
    @Body() updateCategorydDto: UpdateCategoryDto,
    @UploadedFile(new ParseFilePipe({ fileIsRequired: true }))
    file: Express.Multer.File,
    @User() user: UserDocument & { user: HydratedDocument<IUser> },
  ) {
    return this.categoryService.updateCategory(
      params,
      updateCategorydDto,
      user,
      file,
    );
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
  @Delete(':categoryId')
  removeCategory(
    @Param() params: DeleteParamsCategoryDto,
    @User() user: UserDocument & { user: HydratedDocument<IUser> },
  ) {
    return this.categoryService.removeCategory(params, user);
  }
  @Auth([RoleEnum.ADMIN])
  @Get(':categoryId')
  async findOne(@Param() params: UpdateParamsCategoryDto): Promise<ICategory> {
    return await this.categoryService.findCategory(params);
  }
}
