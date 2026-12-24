import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateCartDto } from './dto/create-cart.dto.js';
import { UserDocument } from '../models/user.model.js';
import { productRepository } from '../common/repository/product.repository.js';
import { CartRepository } from '../common/repository/cart.repository.js';
import { ICart } from '../common/interfaces/cart.interface.js';
import { UpdateCartDto } from './dto/update-cart.dto.js';
import { S3Service } from '../common/services/s3.service.js';

@Injectable()
export class CartService {
  constructor(
    private readonly productRepo: productRepository,
    private readonly cartRepo: CartRepository,
    private readonly s3: S3Service,
  ) {}
  async createCart(
    { productId, quantity }: CreateCartDto,
    user: UserDocument,
  ): Promise<ICart> {
    const product = await this.productRepo.findOne({
      filter: { _id: productId },
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    if (product.stock! < quantity) {
      throw new BadRequestException('Out of stock');
    }

    let cart = await this.cartRepo.findOne({
      filter: { createdBy: user._id },
    });
    if (!cart) {
      cart = await this.cartRepo.createOne({
        data: {
          createdBy: user._id,
          products: [{ productId, quantity: quantity > 0 ? quantity : 1 }],
        },
      });
      return cart.toJSON();
    }

    let match = false;
    for (const item of cart.products) {
      if (item.productId.toString() === productId.toString()) {
        match = true;
        const total = item.quantity + quantity;
        if (product.stock! < total) {
          throw new BadRequestException('Out of stock');
        }
        item.quantity = total;
        break;
      }
    }
    if (!match) {
      cart.products.push({ productId, quantity: quantity > 0 ? quantity : 1 });
    }

    await cart.save();
    return cart.toJSON();
  }

  async updateCart(
    { productIds, products }: UpdateCartDto,
    user: UserDocument,
  ): Promise<ICart> {
    if (!productIds?.length && !products?.length) {
      throw new BadRequestException('Nothing to update');
    }

    if (products?.length) {
      for (const { productId, quantity } of products) {
        const product = await this.productRepo.findOne({
          filter: { _id: productId },
        });
        if (!product) {
          throw new NotFoundException('Product not found');
        }
        if (product.stock! < quantity) {
          throw new BadRequestException('Out of stock');
        }
        const updated = await this.cartRepo.findOneAndUpdate({
          filter: { createdBy: user._id, 'products.productId': productId },
          update: { $set: { 'products.$.quantity': quantity } },
        });
        if (!updated) {
          throw new NotFoundException('Product is not in the cart');
        }
      }
    }

    const cart = await this.cartRepo.findOneAndUpdate({
      filter: { createdBy: user._id },
      update: productIds?.length
        ? { $pull: { products: { productId: { $in: productIds } } } }
        : {},
    });
    if (!cart) {
      throw new NotFoundException('Cart not found');
    }
    return cart.toJSON();
  }
  public async findCart(user: UserDocument): Promise<ICart> {
    const cart = await this.cartRepo.findOne({
      filter: { createdBy: user._id },
      options: {
        populate: [
          {
            path: 'products.productId',
            select: 'name image slug salePrice finalPrice stock',
          },
        ],
      },
    });
    if (!cart) {
      throw new NotFoundException('Cart not found');
    }

    const data = cart.toJSON() as any;
    data.products = await Promise.all(
      data.products.map(async (item: any) => {
        const product = item.productId;
        if (product?.image) {
          product.image = await this.s3.getAssetUrl({ Key: product.image });
        }
        return item;
      }),
    );
    return data;
  }

  public async deleteCart(user: UserDocument): Promise<{ message: string }> {
    const cart = await this.cartRepo.findOneAndDelete({
      filter: { createdBy: user._id },
    });
    if (!cart) {
      throw new NotFoundException('Cart not found');
    }
    return { message: 'Done' };
  }
}
