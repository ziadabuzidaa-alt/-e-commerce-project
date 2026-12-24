// import { Types } from "mongoose";
import { ChatEnums } from "../enums/chat.enums.js";
import { IUser } from "./user.interface.js";


export interface IMessage {
  content: string;
  attachments: string[];
  // tags: Types.ObjectId[];
  // createdBy: Types.ObjectId;
  createdAt: Date;
  deletedAt: Date;
  restoredAt: Date;
}
export interface IChat {
  type: ChatEnums;
  messages: IMessage[];
  // createdBy: Types.ObjectId;
  createdAt: Date;
  deletedAt: Date;
  restoredAt: Date;
  group: string;
  roomId: string;
  group_image: string;
  // participants: Types.ObjectId[] | IUser;
}
