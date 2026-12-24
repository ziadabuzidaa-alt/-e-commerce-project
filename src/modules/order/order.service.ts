import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { OrderRepository } from '../../common/repository/order.repository.js';
import { CartRepository } from '../../common/repository/cart.repository.js';
import { productRepository } from '../../common/repository/product.repository.js';
import { CouponRepository } from '../../common/repository/coupon.repository.js';
import { UserDocument } from '../../models/user.model.js';
import { CreateOrderDto, OrderParamsDto } from './dto/create-order.dto.js';
import {
  IOrder,
  IOrderProduct,
} from '../../common/interfaces/order.interface.js';
import { CouponTypeEnum } from '../../common/enums/copon.enums.js';
import { OrderStatusEnum } from '../../common/enums/order.enums.js';
import { RoleEnum } from '../../common/enums/user.enums.js';
import { PaymentService } from '../../payment/payment.service.js';

@Injectable()
export class OrderService {
  constructor(
    private readonly orderRepo: OrderRepository,
    private readonly cartRepo: CartRepository,
    private readonly productRepo: productRepository,
    private readonly couponRepo: CouponRepository,
    private readonly payServ: PaymentService,
  ) {}

  private round = (n: number) => Math.round(n * 100) / 100;
  private releaseCoupon = async (
    couponId: Types.ObjectId | string,
    userId: Types.ObjectId,
  ) => {
    await this.couponRepo.updateOne({
      filter: { _id: couponId, paranoid: false },
      update: {
        $pull: { usedBy: { userId } },
        $inc: { usedCount: -1 },
      },
    });
  };

  public createOrder = async (
    { couponCode, address, phone }: CreateOrderDto,
    user: UserDocument,
  ): Promise<IOrder> => {
    const cart = await this.cartRepo.findOne({
      filter: { createdBy: user._id },
    });
    if (!cart || !cart.products.length) {
      throw new BadRequestException('Cart is empty');
    }

    const products = await this.productRepo.find({
      filter: { _id: { $in: cart.products.map((i) => i.productId) } },
    });
    const productsMap = new Map(products.map((p) => [String(p._id), p]));

    const orderProducts: IOrderProduct[] = [];
    let subtotal = 0;
    for (const item of cart.products) {
      const product = productsMap.get(String(item.productId));
      if (!product) {
        throw new NotFoundException(
          'One of the products is no longer available',
        );
      }
      if ((product.stock ?? 0) < item.quantity) {
        throw new BadRequestException(`Out of stock: ${product.name}`);
      }
      const unitPrice =
        product.finalPrice ?? product.salePrice ?? product.originalPrice;
      if (unitPrice === undefined) {
        throw new BadRequestException(`Product ${product.name} has no price`);
      }
      const itemSubtotal = this.round(unitPrice * item.quantity);
      subtotal += itemSubtotal;
      orderProducts.push({
        productId: product._id,
        quantity: item.quantity,
        unitPrice,
        subtotal: itemSubtotal,
      });
    }
    subtotal = this.round(subtotal);

    let discount = 0;
    let couponId: Types.ObjectId | undefined;
    if (couponCode) {
      const now = new Date();
      const coupon = await this.couponRepo.findOneAndUpdate({
        filter: {
          code: couponCode,
          isActive: true,
          startDate: { $lte: now },
          endDate: { $gte: now },
          'usedBy.userId': { $ne: user._id },
          $and: [
            {
              $or: [
                { usageLimit: { $exists: false } },
                { $expr: { $lt: ['$usedCount', '$usageLimit'] } },
              ],
            },
            {
              $or: [
                { minOrderAmount: { $exists: false } },
                { minOrderAmount: { $lte: subtotal } },
              ],
            },
          ],
        },
        update: {
          $push: { usedBy: { userId: user._id, usedCount: 1 } },
          $inc: { usedCount: 1 },
        },
      });
      if (!coupon) {
        throw new BadRequestException(
          'Invalid, expired, already used coupon or order amount too low',
        );
      }
      couponId = coupon._id;
      discount =
        coupon.type === CouponTypeEnum.PERCENTAGE
          ? Math.min(
              (subtotal * coupon.value) / 100,
              coupon.maxDiscount ?? Infinity,
            )
          : coupon.value;
      discount = this.round(Math.min(discount, subtotal));
    }

    try {
      const order = await this.orderRepo.createOne({
        data: {
          createdBy: user._id,
          products: orderProducts,
          status: OrderStatusEnum.PENDING,
          subtotal,
          couponId,
          discount,
          total: this.round(subtotal - discount),
          address,
          phone,
        },
      });

      await this.cartRepo.updateOne({
        filter: { createdBy: user._id },
        update: { $set: { products: [] } },
      });

      return order.toJSON();
    } catch (error) {
      if (couponId) await this.releaseCoupon(couponId, user._id);
      throw error;
    }
  };

  public confirmOrder = async (
    { orderId }: OrderParamsDto,
    user?: UserDocument,
  ): Promise<IOrder> => {
    const order = await this.orderRepo.findOneAndUpdate({
      filter: { _id: orderId, status: OrderStatusEnum.PENDING },
      update: {
        status: OrderStatusEnum.CONFIRMED,
        confirmedAt: new Date(),
        updatedBy: user?._id,
      },
    });
    if (!order) {
      throw new ConflictException('Order not found or not pending');
    }

    const decremented: IOrderProduct[] = [];
    for (const item of order.products) {
      const result = await this.productRepo.updateOne({
        filter: { _id: item.productId, stock: { $gte: item.quantity } },
        update: { $inc: { stock: -item.quantity, soldItems: item.quantity } },
      });
      if (result.modifiedCount === 0) {
        for (const done of decremented) {
          await this.productRepo.updateOne({
            filter: { _id: done.productId },
            update: {
              $inc: { stock: done.quantity, soldItems: -done.quantity },
            },
          });
        }
        await this.orderRepo.updateOne({
          filter: { _id: orderId },
          update: {
            $set: { status: OrderStatusEnum.PENDING },
            $unset: { confirmedAt: 1 },
          },
        });
        throw new BadRequestException('Some products are out of stock now');
      }
      decremented.push(item);
    }

    return order.toJSON();
  };

  public cancelOrder = async (
    { orderId }: OrderParamsDto,
    user: UserDocument,
    refundAmount?: number,
  ): Promise<IOrder> => {
    const existing = await this.orderRepo.findOne({ filter: { _id: orderId } });
    if (!existing) throw new NotFoundException('Order not found');

    const isAdmin = user.role === RoleEnum.ADMIN;
    if (!isAdmin && String(existing.createdBy) !== String(user._id)) {
      throw new ForbiddenException('Not your order');
    }
    if (existing.status === OrderStatusEnum.CANCELLED) {
      throw new BadRequestException('Order already cancelled');
    }

    let refundData: { refundId: string; refunded: number } | undefined;
    if (
      existing.paymentIntentId &&
      existing.status === OrderStatusEnum.CONFIRMED
    ) {
      refundData = await this.payServ.refundOrder(existing, refundAmount);
    }

    const order = await this.orderRepo.findOneAndUpdate({
      filter: { _id: orderId, status: existing.status },
      update: {
        status: OrderStatusEnum.CANCELLED,
        cancelledAt: new Date(),
        updatedBy: user._id,
        ...(refundData
          ? {
              refundId: refundData.refundId,
              refundedAt: new Date(),
              refundedAmount:
                (existing.refundedAmount ?? 0) + refundData.refunded,
            }
          : {}),
      },
    });
    if (!order) {
      throw new ConflictException('Order status changed, try again');
    }

    if (existing.status === OrderStatusEnum.CONFIRMED) {
      for (const item of existing.products) {
        await this.productRepo.updateOne({
          filter: { _id: item.productId, paranoid: false },
          update: { $inc: { stock: item.quantity, soldItems: -item.quantity } },
        });
      }
    }

    if (existing.couponId) {
      await this.releaseCoupon(
        existing.couponId as Types.ObjectId,
        existing.createdBy as Types.ObjectId,
      );
    }

    return order.toJSON();
  };
}
