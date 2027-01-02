import { Server, Socket } from "socket.io";
import { Server as HttpServer } from "http";
import { verifyToken } from "../utils/security/token.util";
import { chatInitializer } from "../modules/chats/chat";
let io: Server | null = null;
// map to store user id and socket id
export const connectionsSockets = new Map<string, String[]>();

// socket auth middleware
const socketAuthMiddleware = (socket: Socket, next: Function) => {
  //    get token from auth
  const authHeader = socket.handshake.auth.authorization;
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.split(" ")[1]
    : authHeader;

  if (!token) {
    return next(new Error("Authentication token required"));
  }

  // verify token
  const decoded = verifyToken({
    token,
    secret: process.env.USER_JWT_SECRET as string,
  });

  // store user id in socket data
  socket.data = { userId: decoded._id };

  const userSocketsTabs = connectionsSockets.get(decoded._id) || [];
  userSocketsTabs.push(socket.id);
  connectionsSockets.set(decoded._id, userSocketsTabs);

  socket.emit("connected", { user: { _id: socket.data.userId } });

  next();
};

const socketDisconnection = (socket: Socket) => {
  socket.on("disconnect", () => {
    let userTabs = connectionsSockets.get(socket.data.userId);
    if (userTabs) {
      userTabs = userTabs.filter((tab) => tab !== socket.id);
      if (!userTabs.length) {
        connectionsSockets.delete(socket.data.userId);
      } else {
        connectionsSockets.set(socket.data.userId, userTabs);
      }

      socket.broadcast.emit("userDisconnected", {
        userId: socket.data.userId,
      });
    }
  });
};

// initialize socket io
export const initializer = (server: HttpServer) => {
  io = new Server(server, {
    cors: {
      origin: "*",
    },
  });

  // socket middleware
  io.use(socketAuthMiddleware);

  io.on("connection", (socket: Socket) => {
    // initialize chat events
    chatInitializer(socket);
    socketDisconnection(socket);
  });
};

// get socket io instance
export const getIO = () => {
  try {
    if (!io) {
      throw new Error("Socket.io not initialized");
    }
    return io;
  } catch (error) {
    console.error(error);
    return null;
  }
};
