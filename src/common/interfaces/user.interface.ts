import { Document, Types } from "mongoose";
import {
  FRIENDSHIP_STATUS_ENUM,
  GENDER_ENUM,
  OTP_TYPES_ENUM,
  PROVIDERS_ENUM,
  ROLES_ENUM,
} from "../enums/user.enums";
import { JwtPayload } from "jsonwebtoken";
import { Request } from "express";

export interface IOTP {
  type: OTP_TYPES_ENUM;
  code: string;
  expiresAt: number;
  blockedUntil: number | null;
}

export interface IUser extends Document {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  isVerified: boolean;
  phoneNumber?: string;
  DOB?: Date;
  isDeactivated: boolean;
  role: ROLES_ENUM;
  gender: GENDER_ENUM;
  profilePicture?: string;
  coverPicture?: string;
  bio?: string;
  provider: PROVIDERS_ENUM;
  isPublic: boolean;
  googleId?: string;
  OTPS?: IOTP[] | undefined;
  changeCredentialTime: Date | undefined;
}

export interface IBlackListedTokens extends Document {
  tokenId: string;
  expiresAt: Date;
  userId: Types.ObjectId;
}

export interface IRequest extends Request {
  loggedInUser: {
    user: IUser;
    token: JwtPayload;
  };
}

export interface IFriendship extends Document {
  requester: Types.ObjectId;
  recipient: Types.ObjectId;
  status: FRIENDSHIP_STATUS_ENUM;
  deleted: boolean;
}
