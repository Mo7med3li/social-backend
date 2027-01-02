import { IConversation } from "../../common/interfaces/chats.interface";
import { ConversationModel } from "../models/conversations.model";
import { BaseRepository } from "./base.repo";

export class ConversationRepository extends BaseRepository<IConversation> {
  constructor() {
    super(ConversationModel);
  }
}
