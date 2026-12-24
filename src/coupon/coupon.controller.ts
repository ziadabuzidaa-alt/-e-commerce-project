import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { CouponService } from './coupon.service.js';
import { CreateCouponDto } from './dto/create-coupon.dto.js';
import { UpdateCouponDto } from './dto/update-coupon.dto.js';
import { RoleEnum } from '../common/enums/user.enums.js';
import { Auth } from '../common/decorators/auth.decorators.js';
import { User } from '../common/decorators/user.decorator.js';
import type{ UserDocument } from '../models/user.model.js';

@Controller('coupon')
export class CouponController {
  constructor(private readonly couponService: CouponService) {}
  @Auth([RoleEnum.ADMIN])
  @Post('createCoupon')
  createCoupon(
    @Body() createCouponDto: CreateCouponDto,
    @User() user: UserDocument,
  ) {
    return this.couponService.createCoupon(createCouponDto, user);
  }
  @Post()
  create(@Body() createCouponDto: CreateCouponDto) {
    return this.couponService.create(createCouponDto);
  }

  @Get()
  findAll() {
    return this.couponService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.couponService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateCouponDto: UpdateCouponDto) {
    return this.couponService.update(+id, updateCouponDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.couponService.remove(+id);
  }
}
