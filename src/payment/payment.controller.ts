import {
  Controller,
  Headers,
  Param,
  Post,
  type RawBodyRequest,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { RoleEnum } from '../common/enums/user.enums.js';
import { Auth } from '../common/decorators/auth.decorators.js';
import { OrderParamsDto } from '../modules/order/dto/create-order.dto.js';
import { User } from '../common/decorators/user.decorator.js';
import type { UserDocument } from '../models/user.model.js';
import { PaymentService } from './payment.service.js';
import { AuthenticationGuard } from '../common/guard/auth.guard.js';

@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @UseGuards(AuthenticationGuard)
  @Post(':orderId/checkout')
  checkout(@Param() params: OrderParamsDto, @User() user: UserDocument) {
    return this.paymentService.createCheckoutSession(params, user);
  }
  @UseGuards(AuthenticationGuard)
  @Post(':orderId/intent')
  intent(@Param() params: OrderParamsDto, @User() user: UserDocument) {
    return this.paymentService.createPaymentIntent(params, user);
  }
  @UseGuards(AuthenticationGuard)
  @Post('intent/:paymentIntentId/confirm')
  confirm(
    @Param('paymentIntentId') paymentIntentId: string,
    @User() user: UserDocument,
  ) {
    return this.paymentService.confirmPaymentIntent(paymentIntentId, user);
  }
  @Post('webhook')
  webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    return this.paymentService.handleWebhook(req.rawBody as Buffer, signature);
  }
}
