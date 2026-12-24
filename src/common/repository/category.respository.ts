import { Injectable } from '@nestjs/common';
import { DatabaseRepository } from './base.repository.js';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { ICategory } from '../interfaces/category.interface.js';
import { Category } from '../../models/category.model.js';

@Injectable()
export class CategoryRepository extends DatabaseRepository<ICategory> {
  constructor(
    @InjectModel(Category.name) protected readonly model: Model<ICategory>,
  ) {
    super(model);
  }
}
