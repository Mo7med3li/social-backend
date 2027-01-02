import { CHAT_TYPES_ENUM } from "../enums/chats.enum";
import { Types } from "mongoose";
import { Document } from "mongoose";

export interface IConversation extends Document {
  type: CHAT_TYPES_ENUM;
  name: string;
  members: Types.ObjectId[];
}

export interface IMessage extends Document {
  text: string;
  senderId: Types.ObjectId;
  conversationId: Types.ObjectId;
  attachments: string[];
}
