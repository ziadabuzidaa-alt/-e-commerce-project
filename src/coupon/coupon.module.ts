import { Module } from "@nestjs/common";
import { CouponModelModule } from "../models/coupon.model.js";
import { CouponController } from "./coupon.controller.js";
import { CouponService } from "./coupon.service.js";
import { CouponRepository } from "../common/repository/coupon.repository.js";

@Module({
  imports: [CouponModelModule],
  controllers: [CouponController],
  providers: [CouponService, CouponRepository],
})
export class CouponModule {}
