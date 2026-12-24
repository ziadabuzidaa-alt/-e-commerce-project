import { Injectable } from '@nestjs/common';
import { DatabaseRepository } from './base.repository.js';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { IBrand } from '../interfaces/brand.interface.js';
import { Brand } from '../../models/brand.model.js';

@Injectable()
export class BrandRepository extends DatabaseRepository<IBrand> {
  constructor(@InjectModel(Brand.name) protected readonly model: Model<IBrand>) {
    super(model);
  }
}
