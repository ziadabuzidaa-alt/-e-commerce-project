import { Injectable } from "@nestjs/common";
import { DatabaseRepository } from "./base.repository.js";
import { IOrder } from "../interfaces/order.interface.js";
import { Model } from "mongoose";
import { InjectModel } from "@nestjs/mongoose";
import { Order } from "../../models/order.model.js";

@Injectable()
export class OrderRepository extends DatabaseRepository<IOrder> {


  constructor(
    @InjectModel(Order.name) protected override readonly model: Model<IOrder>,
  ) {
    super(model);
  }
}
