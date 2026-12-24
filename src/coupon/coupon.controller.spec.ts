import { Test, TestingModule } from '@nestjs/testing';
import { CouponController } from './coupon.controller.js';
import { CouponService } from './coupon.service.js';

describe('CouponController', () => {
  let controller: CouponController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CouponController],
      providers: [CouponService],
    }).compile();

    controller = module.get<CouponController>(CouponController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
