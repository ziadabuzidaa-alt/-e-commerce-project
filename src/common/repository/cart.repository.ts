import { Injectable } from '@nestjs/common';
import { DatabaseRepository } from './base.repository.js';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { ICart } from '../interfaces/cart.interface.js';
import { Cart } from '../../models/cart.model.js';

@Injectable()
export class CartRepository extends DatabaseRepository<ICart> {
  constructor(
    @InjectModel(Cart.name) protected readonly model: Model<ICart>,
  ) {
    super(model);
  }
}
