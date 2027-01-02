import cors from "cors";
import { config } from "dotenv";
import express, { type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { resolve } from "node:path";
import { connectDB } from "./DB/connection.db";
import { initializer } from "./gateways/socketio.gateway";
import * as controllers from "./modules/index";
import { errorHandler } from "./utils/response/error.response";

config({ path: resolve("config/.env") });

// variables
const port = process.env.PORT || 3000;
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 2000,
  message: "Too many requests, please try again later.",
});

export const bootstrap = () => {
  // initialize express app
  const app = express();

  //third party middlewares
  app.use(cors(), helmet(), express.json(), limiter);

  // landing route
  app.get("/", (req: Request, res: Response) => {
    res.status(200).json({
      message: `Welcome to ${process.env.APPLICATION_NAME} API`,
    });
  });

  // connect to database
  connectDB();

  // routes
  app.use("/api/auth", controllers.authRouter);
  app.use("/api/users", controllers.usersRouter);
  app.use("/api/posts", controllers.postsRouter);
  app.use("/api/comments", controllers.commentsRouter);
  app.use("/api/reacts", controllers.reactsRouter);

  //   all other routes
  app.all("{/*dummy}", (req: Request, res: Response) => {
    res
      .status(404)
      .json({ message: "route not found , please check the documentation" });
  });

  // error handling
  app.use(errorHandler);

  // start the server
  const server = app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });

  // initialize socket.io
  initializer(server);
};
