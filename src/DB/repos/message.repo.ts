import { IMessage } from "../../common/interfaces/chats.interface";
import { MessageModel } from "../models/messages.model";
import { BaseRepository } from "./base.repo";

export class MessageRepository extends BaseRepository<IMessage> {
  constructor() {
    super(MessageModel);
  }
}
