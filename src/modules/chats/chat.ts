import { Socket } from "socket.io";
import { ChatEvents } from "./chat.events";

export const chatInitializer = (socket: Socket) => {
  const chatEvents = new ChatEvents(socket);
  chatEvents.sendPrivateMessageEvent();
  chatEvents.getChatHistoryEvent();
  chatEvents.sendGroupMessageEvent();
  chatEvents.getGroupChatHistoryEvent();
};
