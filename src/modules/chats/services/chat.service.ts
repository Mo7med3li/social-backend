import { Socket } from "socket.io";
import { CHAT_TYPES_ENUM } from "../../../common/enums/chats.enum";
import { ConversationRepository } from "../../../DB/repos/conversations.repo";
import { MessageRepository } from "../../../DB/repos/message.repo";
import { getIO } from "../../../gateways/socketio.gateway";

export class ChatService {
  private conversationRepository: ConversationRepository =
    new ConversationRepository();
  private messageRepository: MessageRepository = new MessageRepository();

  // join private chat
  async joinPrivateChat({
    socket,
    targetUserId,
  }: {
    socket: Socket;
    targetUserId: string;
  }) {
    let conversation = await this.conversationRepository.findOneDocument({
      type: CHAT_TYPES_ENUM.DIRECT,
      members: {
        $all: [socket.data.userId, targetUserId],
      },
    });

    if (!conversation) {
      // create conversation
      conversation = await this.conversationRepository.createNewDocument({
        type: CHAT_TYPES_ENUM.DIRECT,
        members: [socket.data.userId, targetUserId],
      });
    }
    socket.join(conversation?._id.toString());
    return conversation;
  }

  // send message to private chat
  async sendMessageService({
    socket,
    data,
  }: {
    socket: Socket;
    data: { text: string; targetUserId: string };
  }) {
    const conversation = await this.joinPrivateChat({
      socket,
      targetUserId: data.targetUserId,
    });

    //  create message
    const message = await this.messageRepository.createNewDocument({
      conversationId: conversation._id,
      senderId: socket.data.userId,
      text: data.text,
    });

    getIO()?.to(conversation._id.toString()).emit("message-sent", message);
  }

  // get chat history
  async getChatHistory({
    socket,
    targetUserId,
  }: {
    socket: Socket;
    targetUserId: string;
  }) {
    const conversation = await this.joinPrivateChat({
      socket,
      targetUserId,
    });

    const messages = await this.messageRepository.findAllDocuments({
      conversationId: conversation._id,
    });
    socket.emit("chat-history", messages);
  }

  // join group chat
  async joinGroupChat({
    socket,
    targetGroupId,
  }: {
    socket: Socket;
    targetGroupId: string;
  }) {
    let conversation = await this.conversationRepository.findOneDocument({
      type: CHAT_TYPES_ENUM.GROUP,
      _id: targetGroupId,
    });

    if (!conversation) {
      throw new Error("Conversation not found");
    }

    socket.join(conversation._id.toString());
    return conversation;
  }

  // send message to group
  async sendMessageToGroup({
    socket,
    data,
  }: {
    socket: Socket;
    data: { text: string; targetGroupId: string };
  }) {
    const conversation = await this.joinGroupChat({
      socket,
      targetGroupId: data.targetGroupId,
    });

    //  create message
    const message = await this.messageRepository.createNewDocument({
      conversationId: conversation._id,
      senderId: socket.data.userId,
      text: data.text,
    });

    getIO()?.to(conversation._id.toString()).emit("message-sent", message);
  }

  // get group chat history
  async getGroupChatHistory({
    socket,
    targetGroupId,
  }: {
    socket: Socket;
    targetGroupId: string;
  }) {
    const messages = await this.messageRepository.findAllDocuments({
      conversationId: targetGroupId,
    });
    socket.emit("group-chat-history", messages);
  }
}
