import { Router } from "express";
import { validationMiddleware } from "../../middlewares/validation.middleware";
import {
  createGroupSchema,
  responseFriendRequestSchema,
  sendFriendRequestSchema,
  unfriendSchema,
  updatePasswordSchema,
  updateProfileSchema,
} from "./schema/users.validation";
import usersService from "./services/users.service";
import { authMiddleware } from "../../middlewares/auth.middleware";

export const usersRouter = Router();

usersRouter.get("/", (req, res) => {
  res.send("Hello Users");
});
/// get user profile
usersRouter.get("/profile", authMiddleware(), usersService.getProfile);

// update user profile
usersRouter.patch(
  "/",
  authMiddleware(),
  validationMiddleware(updateProfileSchema),
  usersService.updateProfile,
);

// update password
usersRouter.patch(
  "/update-password",
  authMiddleware(),
  validationMiddleware(updatePasswordSchema),
  usersService.updatePassword,
);

// send friend request
usersRouter.post(
  "/friend-request/:userId",
  authMiddleware(),
  validationMiddleware(sendFriendRequestSchema),
  usersService.sendFriendRequest,
);

// list requests
usersRouter.get(
  "/requests",
  authMiddleware(),
  usersService.listRequestsFriendship,
);

// list friends
usersRouter.get("/friends", authMiddleware(), usersService.listFriends);

// unfriend
usersRouter.delete(
  "/unfriend/:friendId",
  authMiddleware(),
  validationMiddleware(unfriendSchema),
  usersService.unfriend,
);

// response friend request
usersRouter.patch(
  "/response-request/:requestId",
  authMiddleware(),
  validationMiddleware(responseFriendRequestSchema),
  usersService.responseFriendRequest,
);

// create group
usersRouter.post(
  "/group",
  authMiddleware(),
  validationMiddleware(createGroupSchema),
  usersService.createGroup,
);

// list groups
usersRouter.get("/groups", authMiddleware(), usersService.listGroups);
