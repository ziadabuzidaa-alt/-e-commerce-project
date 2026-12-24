import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { OrderService } from './order.service.js';
import { CancelOrderDto, CreateOrderDto, OrderParamsDto } from './dto/create-order.dto.js';
import { UpdateOrderDto } from './dto/update-order.dto.js';
import { Auth } from '../../common/decorators/auth.decorators.js';
import { RoleEnum } from '../../common/enums/user.enums.js';
import { User } from '../../common/decorators/user.decorator.js';
import type { UserDocument } from '../../models/user.model.js';
import { AuthenticationGuard } from '../../common/guard/auth.guard.js';

@Controller('order')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @UseGuards(AuthenticationGuard)
  @Post('createOrder')
  createOrder(@Body() dto: CreateOrderDto, @User() user: UserDocument) {
    return this.orderService.createOrder(dto, user);
  }

  @UseGuards(AuthenticationGuard)
  @Patch(':orderId/confirm')
  confirmOrder(@Param() params: OrderParamsDto, @User() user: UserDocument) {
    return this.orderService.confirmOrder(params, user);
  }

  @Auth([RoleEnum.USER, RoleEnum.ADMIN])
  @Patch(':orderId/cancel')
  cancelOrder(
    @Param() params: OrderParamsDto,
    @Body() body: CancelOrderDto,
    @User() user: UserDocument,
  ) {
    return this.orderService.cancelOrder(params, user, body?.refundAmount);
  }
}
