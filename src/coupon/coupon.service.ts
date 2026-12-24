import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { CreateCouponDto } from './dto/create-coupon.dto.js';
import { UpdateCouponDto } from './dto/update-coupon.dto.js';
import { CouponRepository } from '../common/repository/coupon.repository.js';
import { UserDocument } from '../models/user.model.js';
import { ICoupon } from '../common/interfaces/coupon.interface.js';
import { now } from 'mongoose';

@Injectable()
export class CouponService {
  constructor(private readonly couponRepo: CouponRepository) {}

 public async createCoupon(
  {
    code,
    type,
    value,
    maxDiscount,
    minOrderAmount,
    startDate,
    endDate,
    usageLimit,
    isActive,
  }: CreateCouponDto,
  user: UserDocument,
): Promise<ICoupon> {
  const duplicated = await this.couponRepo.findOne({
    filter: { code, paranoid: false },
  });
  if (duplicated) {
    throw new ConflictException('Coupon code already exists');
  }

  const coupon = await this.couponRepo.createOne({
    data: {
      code,
      type,
      value,
      maxDiscount,
      minOrderAmount,
      startDate,
      endDate,
      usageLimit,
      isActive,
      createdBy: user._id,
    },
  });
  return coupon.toJSON();
}
  create(createCouponDto: CreateCouponDto) {
    return 'This action adds a new coupon';
  }

  findAll() {
    return `This action returns all coupon`;
  }

  findOne(id: number) {
    return `This action returns a #${id} coupon`;
  }

  update(id: number, updateCouponDto: UpdateCouponDto) {
    return `This action updates a #${id} coupon`;
  }

  remove(id: number) {
    return `This action removes a #${id} coupon`;
  }
}
