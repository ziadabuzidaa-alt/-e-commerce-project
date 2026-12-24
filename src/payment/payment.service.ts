import {
  BadRequestException,
  ConflictException,
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { OrderRepository } from '../common/repository/order.repository.js';
import { productRepository } from '../common/repository/product.repository.js';
import { S3Service } from '../common/services/s3.service.js';
import { OrderService } from '../modules/order/order.service.js';
import { OrderParamsDto } from '../modules/order/dto/create-order.dto.js';
import { UserDocument } from '../models/user.model.js';
import { OrderStatusEnum } from '../common/enums/order.enums.js';

type WrapperType<T> = T;

@Injectable()
export class PaymentService {
  private readonly stripe: Stripe;
  private readonly webhookSecret: string;
  private readonly successUrl: string;
  private readonly cancelUrl: string;
  constructor(
    private readonly configService: ConfigService,
    private readonly orderRepo: OrderRepository,
    private readonly productRepo: productRepository,
    @Inject(forwardRef(() => OrderService))
    private readonly orderService: WrapperType<OrderService>,
    private readonly s3: S3Service,
  ) {
    const key = this.configService.get<string>('STRIPE_SECRET_KEY');
    const secret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET');
    if (!key || !secret) {
      throw new Error('Stripe keys are missing in .env');
    }
    this.stripe = new Stripe(key);
    this.webhookSecret = secret;
    this.successUrl = this.configService.get<string>(
      'STRIPE_SUCCESS_URL',
    ) as string;
    this.cancelUrl = this.configService.get<string>(
      'STRIPE_CANCEL_URL',
    ) as string;
  }

  private toCents = (amount: number) => Math.round(amount * 100);

  public createCheckoutSession = async (
    { orderId }: OrderParamsDto,
    user: UserDocument,
  ): Promise<{ url: string | null }> => {
    const order = await this.orderRepo.findOne({
      filter: {
        _id: orderId,
        createdBy: user._id,
        status: OrderStatusEnum.PENDING,
      },
    });
    if (!order) {
      throw new NotFoundException('Pending order not found');
    }

    const products = await this.productRepo.find({
      filter: {
        _id: { $in: order.products.map((i) => i.productId) },
        paranoid: false,
      },
    });
    const productsMap = new Map(products.map((p) => [String(p._id), p]));

    const line_items: Stripe.Checkout.SessionCreateParams.LineItem[] =
      await Promise.all(
        order.products.map(async (item) => {
          const product = productsMap.get(String(item.productId));
          const image = product?.image
            ? await this.s3.getAssetUrl({ Key: product.image })
            : undefined;
          return {
            quantity: item.quantity,
            price_data: {
              currency: 'usd',
              unit_amount: this.toCents(item.unitPrice),
              product_data: {
                name: product?.name ?? 'Product',
                ...(image ? { images: [image] } : {}),
              },
            },
          };
        }),
      );

    let discounts: Stripe.Checkout.SessionCreateParams.Discount[] | undefined;
    if (order.discount > 0) {
      const coupon = await this.stripe.coupons.create({
        amount_off: this.toCents(order.discount),
        currency: 'usd',
        duration: 'once',
        name: 'Discount',
      });
      discounts = [{ coupon: coupon.id }];
    }

    const session = await this.stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: user.email,
      line_items,
      discounts,
      metadata: { orderId: String(order._id), userId: String(user._id) },
      payment_intent_data: { metadata: { orderId: String(order._id) } },
      success_url: this.successUrl,
      cancel_url: this.cancelUrl,
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    });

    await this.orderRepo.updateOne({
      filter: { _id: order._id },
      update: { $set: { checkoutSessionId: session.id } },
    });

    return { url: session.url };
  };

  public createPaymentIntent = async (
    { orderId }: OrderParamsDto,
    user: UserDocument,
  ): Promise<{ clientSecret: string | null; paymentIntentId: string }> => {
    const order = await this.orderRepo.findOne({
      filter: {
        _id: orderId,
        createdBy: user._id,
        status: OrderStatusEnum.PENDING,
      },
    });
    if (!order) {
      throw new NotFoundException('Pending order not found');
    }

    const subtotal = order.products.reduce(
      (sum, item) => sum + this.toCents(item.unitPrice) * item.quantity,
      0,
    );
    const amount = subtotal - this.toCents(order.discount || 0);

    const intent = await this.stripe.paymentIntents.create(
      {
        amount,
        currency: 'usd',
        receipt_email: user.email,
        automatic_payment_methods: { enabled: true },
        metadata: { orderId: String(order._id), userId: String(user._id) },
      },
      { idempotencyKey: `intent-${String(order._id)}-${amount}` },
    );

    return { clientSecret: intent.client_secret, paymentIntentId: intent.id };
  };

  public handleWebhook = async (
    rawBody: Buffer,
    signature: string,
  ): Promise<{ received: boolean }> => {
    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        this.webhookSecret,
      );
    } catch {
      throw new BadRequestException('Invalid webhook signature');
    }

    if (event.type === 'payment_intent.succeeded') {
      const intent = event.data.object as Stripe.PaymentIntent;
      const orderId = intent.metadata?.orderId;
      if (!orderId) {
        return { received: true };
      }

      await this.orderRepo.updateOne({
        filter: { _id: orderId, paidAt: null },
        update: { $set: { paymentIntentId: intent.id, paidAt: new Date() } },
      });

      const order = await this.orderRepo.findOne({ filter: { _id: orderId } });
      if (!order) {
        return { received: true };
      }

      if (order.paymentIntentId !== intent.id) {
        await this.refund(intent.id);
        return { received: true };
      }

      try {
        await this.orderService.confirmOrder({ orderId });
      } catch (error) {
        if (error instanceof ConflictException) {
          return { received: true };
        }
        if (!(error instanceof BadRequestException)) {
          throw error;
        }
        await this.refund(intent.id);
        console.error(`Order ${orderId} refunded:`, error.message);
      }
    }

    return { received: true };
  };
  public confirmPaymentIntent = async (
    paymentIntentId: string,
    user: UserDocument,
  ): Promise<{ status: string }> => {
    const intent = await this.stripe.paymentIntents.retrieve(paymentIntentId);
    if (intent.metadata.userId !== String(user._id)) {
      throw new NotFoundException('Payment intent not found');
    }

    const confirmed = await this.stripe.paymentIntents.confirm(intent.id, {
      payment_method: 'pm_card_visa',
      return_url: this.successUrl,
    });

    return { status: confirmed.status };
  };

  private refund = async (paymentIntentId: string) => {
    await this.stripe.refunds.create(
      { payment_intent: paymentIntentId },
      { idempotencyKey: `refund-${paymentIntentId}` },
    );
  };

  public refundOrder = async (
    order: {
      _id: unknown;
      paymentIntentId?: string;
      total: number;
      refundedAmount?: number;
    },
    amount?: number, 
  ): Promise<{ refundId: string; refunded: number }> => {
    if (!order.paymentIntentId) {
      throw new BadRequestException('Order was not paid');
    }
    const alreadyRefunded = order.refundedAmount ?? 0;
    const remaining = this.round2(order.total - alreadyRefunded);
    const toRefund = amount ?? remaining;

    if (toRefund <= 0 || toRefund > remaining) {
      throw new BadRequestException(
        `Refund must be between 0 and ${remaining}`,
      );
    }
    try {
      const refund = await this.stripe.refunds.create(
        {
          payment_intent: order.paymentIntentId,
          amount: this.toCents(toRefund),
          metadata: { orderId: String(order._id) },
        },
        {
          idempotencyKey: `refund-${String(order._id)}-${this.toCents(alreadyRefunded)}-${this.toCents(toRefund)}`,
        },
      );
      return { refundId: refund.id, refunded: toRefund };
    } catch (error) {
      throw new BadRequestException(
        `Refund failed: ${(error as Error).message}`,
      );
    }
  };

  private round2 = (n: number) => Math.round(n * 100) / 100;
}
