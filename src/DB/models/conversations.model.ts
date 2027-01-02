import { model, Schema } from "mongoose";
import { CHAT_TYPES_ENUM } from "../../common/enums/chats.enum";
import { IConversation } from "../../common/interfaces/chats.interface";

const conversationSchema = new Schema<IConversation>({
  type: {
    type: String,
    enum: CHAT_TYPES_ENUM,
    default: CHAT_TYPES_ENUM.DIRECT,
  },
  name: String,
  members: [
    {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  ],
});

export const ConversationModel = model<IConversation>(
  "Conversation",
  conversationSchema,
);
