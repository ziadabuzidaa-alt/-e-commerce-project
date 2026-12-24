import { Args, Query, Resolver } from '@nestjs/graphql';
import { ProductService } from './product.service.js';
import { PaginateProductResponse } from './entities/product.entity.js';
import { PaginateGqlDto } from '../../common/utils/paginateGql.dto.js';
import { IPaginate } from '../../common/interfaces/paginate.interface.js';
import { IProduct } from '../../common/interfaces/product.interface.js';

@Resolver()
export class ProductResolver {
  constructor(private readonly productServ: ProductService) {}

  @Query(() => PaginateProductResponse)
  async allProducts(@Args() arg: PaginateGqlDto): Promise<IPaginate<IProduct>> {
    return this.productServ.findAll(arg);
  }
}
