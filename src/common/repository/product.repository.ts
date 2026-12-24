import { Injectable } from '@nestjs/common';
import { DatabaseRepository } from './base.repository.js';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { IProduct } from '../interfaces/product.interface.js';
import { Product } from '../../models/product.model.js';

@Injectable()
export class productRepository extends DatabaseRepository<IProduct> {
  constructor(
    @InjectModel(Product.name) protected readonly model: Model<IProduct>,
  ) {
    super(model);
  }
}
