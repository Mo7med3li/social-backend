import { model, Schema } from "mongoose";
import { IMessage } from "../../common/interfaces/chats.interface";

const messageSchema = new Schema<IMessage>({
  text: String,
  senderId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  conversationId: {
    type: Schema.Types.ObjectId,
    ref: "Conversation",
    required: true,
  },
  attachments: [String],
});

export const MessageModel = model<IMessage>("Message", messageSchema);
