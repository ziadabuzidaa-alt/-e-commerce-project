import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CartService } from './cart.service.js';
import { CreateCartDto } from './dto/create-cart.dto.js';
import type { UserDocument } from '../models/user.model.js';
import { User } from '../common/decorators/user.decorator.js';
import { AuthenticationGuard } from '../common/guard/auth.guard.js';
import { UpdateCartDto } from './dto/update-cart.dto.js';
import { CustomCacheInterceptor } from '../common/Interceptors/cache.interceptors.js';
import { personalCache } from '../common/decorators/personalCache.decorator.js';
import { TTL } from '../common/decorators/ttl.decorator.js';

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}
  @UseGuards(AuthenticationGuard)
  @Post('createCart')
  create(@Body() createCartDto: CreateCartDto, @User() user: UserDocument) {
    return this.cartService.createCart(createCartDto, user);
  }

  @UseGuards(AuthenticationGuard)
  @Patch('updateCart')
  updateCart(@Body() updateCartDto: UpdateCartDto, @User() user: UserDocument) {
    return this.cartService.updateCart(updateCartDto, user);
  }
  // @UseInterceptors(CustomCacheInterceptor)
  // @personalCache()
  // @TTL(60)
  @UseGuards(AuthenticationGuard)
  @Get('findCart')
  findCart(@User() user: UserDocument) {
    return this.cartService.findCart(user);
  }

  @UseGuards(AuthenticationGuard)
  @Delete('deleteCart')
  deleteCart(@User() user: UserDocument) {
    return this.cartService.deleteCart(user);
  }
}
