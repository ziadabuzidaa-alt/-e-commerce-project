import { Injectable } from '@nestjs/common';
import { DatabaseRepository } from './base.repository.js';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';

import { ICoupon } from '../interfaces/coupon.interface.js';
import { Coupon } from '../../models/coupon.model.js';

@Injectable()
export class CouponRepository extends DatabaseRepository<ICoupon> {
  constructor(
    @InjectModel(Coupon.name) protected readonly model: Model<ICoupon>,
  ) {
    super(model);
  }
}
