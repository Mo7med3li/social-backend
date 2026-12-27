import { Request, Response } from "express";
import { JwtPayload } from "jsonwebtoken";
import { Types } from "mongoose";
import {
  FRIENDSHIP_STATUS_ENUM,
  PASSWORD_ENUM,
  PROVIDERS_ENUM,
} from "../../../common/enums/user.enums";
import { IRequest } from "../../../common/interfaces/user.interface";
import { UserModel } from "../../../DB/models/user.model";
import { FriendshipRepository } from "../../../DB/repos/friendship.repo";
import { UserRepository } from "../../../DB/repos/user.repo";
import {
  ApplicationError,
  BadRequestError,
  NotFoundError,
} from "../../../utils/response/error.response";
import {
  compareHash,
  generateHash,
} from "../../../utils/security/hashing.security";
import { revokeToken } from "../../../utils/security/token.util";
import { ConversationRepository } from "../../../DB/repos/conversations.repo";
import { CHAT_TYPES_ENUM } from "../../../common/enums/chats.enum";

const friendProfileSelect = "firstName lastName email profilePicture";

class UsersService {
  // repos
  private userRepo = new UserRepository(UserModel);
  private friendshipRepo: FriendshipRepository = new FriendshipRepository();
  private conversationRepo: ConversationRepository =
    new ConversationRepository();

  // services

  // get profile
  getProfile = async (req: Request, res: Response) => {
    const user = await this.userRepo.findUser({
      filter: {
        _id: req.loggedInUser?.user._id!,
      },
      projection: "-password -OTPS",
    });
    if (!user) {
      throw new NotFoundError("User not found");
    }

    return res.status(200).json({ user });
  };

  // send friend request
  sendFriendRequest = async (req: Request, res: Response) => {
    const {
      user: { _id: requesterId },
    } = (req as IRequest).loggedInUser;
    const recipientId = req.params.userId;
    if (!recipientId || Array.isArray(recipientId)) {
      throw new BadRequestError("Invalid user id");
    }
    if (requesterId.equals(recipientId)) {
      throw new BadRequestError("You cannot send a friend request to yourself");
    }
    const recipientObjectId = new Types.ObjectId(recipientId);
    const recipient = await this.userRepo.findOneDocument({
      _id: recipientObjectId,
    });
    if (!recipient) {
      throw new NotFoundError(
        "the user you are trying to send friend request to is not found",
      );
    }
    const existingFriendship = await this.friendshipRepo.findOneDocument({
      $or: [
        { requester: requesterId, recipient: recipientObjectId },
        { requester: recipientObjectId, recipient: requesterId },
      ],
      deleted: false,
    });
    if (existingFriendship) {
      throw new ApplicationError(
        existingFriendship.status === FRIENDSHIP_STATUS_ENUM.ACCEPTED
          ? "You are already friends"
          : "Friend request already sent",
        409,
      );
    }
    await this.friendshipRepo.createNewDocument({
      requester: requesterId,
      recipient: recipientObjectId,
      status: FRIENDSHIP_STATUS_ENUM.PENDING,
    });
    return res
      .status(201)
      .json({ message: "Friend request sent successfully" });
  };

  // list requests
  listRequestsFriendship = async (req: Request, res: Response) => {
    const {
      user: { _id: userId },
    } = (req as IRequest).loggedInUser;
    const requests = await this.friendshipRepo.findAllDocuments(
      {
        recipient: userId,
        status: FRIENDSHIP_STATUS_ENUM.PENDING,
        deleted: false,
      },
      undefined,
      {
        populate: [
          {
            path: "requester",
            select: friendProfileSelect,
          },
        ],
      },
    );
    return res
      .status(200)
      .json({ message: "Requests fetched successfully", requests });
  };

  // list friends
  listFriends = async (req: Request, res: Response) => {
    const {
      user: { _id: userId },
    } = (req as IRequest).loggedInUser;
    const friendships = await this.friendshipRepo.findAllDocuments(
      {
        $or: [{ requester: userId }, { recipient: userId }],
        status: FRIENDSHIP_STATUS_ENUM.ACCEPTED,
        deleted: false,
      },
      undefined,
      {
        populate: [
          { path: "requester", select: friendProfileSelect },
          { path: "recipient", select: friendProfileSelect },
        ],
      },
    );
    const friends = friendships.map((friendship) => {
      const requester = friendship.requester as unknown as {
        _id: Types.ObjectId;
      };
      const iAmRequester = requester._id.equals(userId);
      return iAmRequester ? friendship.recipient : friendship.requester;
    });
    return res
      .status(200)
      .json({ message: "Friends fetched successfully", friends });
  };

  // response friend request
  responseFriendRequest = async (req: Request, res: Response) => {
    const {
      user: { _id: userId },
    } = (req as IRequest).loggedInUser;
    const { response } = req.body;
    const { requestId } = req.params;
    const request = await this.friendshipRepo.findOneDocument({
      _id: requestId as unknown as Types.ObjectId,
      recipient: userId,
      status: FRIENDSHIP_STATUS_ENUM.PENDING,
      deleted: false,
    });
    if (!request) {
      throw new NotFoundError("Request not found");
    }
    request.status = response;
    await request.save();
    return res.status(200).json({
      message: `Request ${response == FRIENDSHIP_STATUS_ENUM.ACCEPTED ? "accepted" : "rejected"} successfully`,
    });
  };

  // unfriend
  unfriend = async (req: Request, res: Response) => {
    const { friendId } = req.params;
    const user = req.loggedInUser?.user;
    const friendship = await this.friendshipRepo.findOneDocument({
      $or: [
        { requester: user?._id!, recipient: friendId! },
        { requester: friendId!, recipient: user?._id! },
      ],
      status: FRIENDSHIP_STATUS_ENUM.ACCEPTED,
      deleted: false,
    });
    if (!friendship) {
      throw new NotFoundError("Friendship not found");
    }
    friendship.deleted = true;
    await friendship.save();
    return res.status(200).json({
      message: "Unfriend successfully",
    });
  };

  // update profile
  updateProfile = async (req: Request, res: Response) => {
    const user = await this.userRepo.findUser({
      filter: {
        _id: req.loggedInUser?.user._id!,
      },
      projection: "-password -OTPS",
    });
    if (!user) {
      throw new NotFoundError("User not found");
    }
    const { firstName, lastName, gender, phoneNumber, DOB } = req.body;

    if (firstName) {
      user.firstName = firstName;
    }
    if (lastName) {
      user.lastName = lastName;
    }
    if (gender) {
      user.gender = gender;
    }
    if (phoneNumber) {
      user.phoneNumber = phoneNumber;
    }
    if (DOB) {
      user.DOB = DOB;
    }
    user.increment();
    await user.save();
    return res.status(200).json({ user });
  };

  // update password
  updatePassword = async (req: Request, res: Response) => {
    const user = req.loggedInUser?.user;
    const dbUser = await this.userRepo.findUser({
      filter: { _id: user!._id },
      projection: "password",
    });
    if (user?.provider === PROVIDERS_ENUM.GOOGLE) {
      throw new BadRequestError(
        "Google accounts sign in with Google. Password cannot be changed here.",
      );
    }

    const { oldPassword, password, flag } = req.body;
    let updatedData: Record<string, unknown> = {};
    if (
      !(await compareHash({ plainText: oldPassword, hash: dbUser?.password! }))
    ) {
      throw new BadRequestError("old password is incorrect");
    }
    if (oldPassword === password) {
      throw new BadRequestError(
        "new password cannot be the same as old password",
      );
    }
    switch (flag) {
      case PASSWORD_ENUM.SIGNED_OUT_FROM_ALL:
        updatedData.changeCredentialTime = new Date();
        break;
      case PASSWORD_ENUM.SIGNED_OUT_FROM_CURRENT_DEVICE:
        await revokeToken(req.loggedInUser?.token as JwtPayload);
        break;
      default:
        break;
    }
    const updatedUser = await this.userRepo.findDOcumentAndUpdate(
      { _id: user?._id! },
      {
        password: await generateHash({ plainText: password }),
        ...updatedData,
      },
    );
    if (!updatedUser) {
      throw new BadRequestError("failed to update password");
    }
    return res.json({
      message: "password updated successfully",
    });
  };

  // create group
  createGroup = async (req: Request, res: Response) => {
    const userId = req.loggedInUser?.user._id;
    const { name, membersIds } = req.body;
    // check if members exist it return the length of the array
    const members = await this.userRepo.findAllDocuments({
      _id: { $in: membersIds },
    });

    if (members.length !== membersIds.length) {
      throw new BadRequestError("some members are not members of the app");
    }

    const friends = await this.friendshipRepo.findAllDocuments({
      $or: [
        { requester: userId!, recipient: { $in: membersIds } },
        { requester: { $in: membersIds }, recipient: userId! },
      ],
      status: FRIENDSHIP_STATUS_ENUM.ACCEPTED,
    });
    if (friends.length !== membersIds.length) {
      throw new BadRequestError("some members are not friends");
    }

    const group = await this.conversationRepo.createNewDocument({
      name,
      members: [userId!, ...membersIds],
      type: CHAT_TYPES_ENUM.GROUP,
    });
    return res.json({
      message: "group created successfully",
      group,
    });
  };

  // list groups
  listGroups = async (req: Request, res: Response) => {
    const userId = req.loggedInUser?.user._id;
    const groups = await this.conversationRepo.findAllDocuments({
      members: { $in: [userId!] },
      type: CHAT_TYPES_ENUM.GROUP,
    });
    return res.json({
      message: "groups retrieved successfully",
      groups,
    });
  };
}

export default new UsersService();
