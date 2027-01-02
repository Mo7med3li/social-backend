import { Socket } from "socket.io";
import { ChatService } from "./services/chat.service";

export class ChatEvents {
  private chatService = new ChatService();
  constructor(private socket: Socket) {}

  sendPrivateMessageEvent() {
    this.socket.on("send-private-message", (data) => {
      this.chatService.sendMessageService({
        socket: this.socket,
        data,
      });
    });
  }

  getChatHistoryEvent() {
    this.socket.on("get-chat-history", (targetUserId) => {
      this.chatService.getChatHistory({
        socket: this.socket,
        targetUserId,
      });
    });
  }

  sendGroupMessageEvent() {
    this.socket.on("send-group-message", (data) => {
      this.chatService.sendMessageToGroup({
        socket: this.socket,
        data,
      });
    });
  }

  getGroupChatHistoryEvent() {
    this.socket.on("get-group-chat", (targetGroupId) => {
      this.chatService.getGroupChatHistory({
        socket: this.socket,
        targetGroupId,
      });
    });
  }
}
