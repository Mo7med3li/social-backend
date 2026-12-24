import jwt, { JwtPayload, type SignOptions } from "jsonwebtoken";
import { BlackListedTokensModel } from "../../DB/models/black-listed-tokens.model";
import { BlackListedTokenRepository } from "../../DB/repos/black-listed-token.repo";
import { BadRequestError } from "../response/error.response";
import {
  IBlackListedTokens,
  IUser,
} from "../../common/interfaces/user.interface";
import { randomUUID } from "crypto";

export const generateToken = ({
  payload = {},
  secret = process.env.USER_JWT_SECRET,
  options = {
    expiresIn: Number(process.env.ACCESS_TOKEN_EXPIRATION_TIME),
  },
}: {
  payload?: Record<string, unknown>;
  secret?: string;
  options?: SignOptions;
}) => {
  return jwt.sign(payload, secret as string, options);
};

export const verifyToken = ({
  token,
  secret = process.env.USER_JWT_SECRET,
}: {
  token: string;
  secret?: string;
}) => {
  return jwt.verify(token, secret as string) as JwtPayload;
};

export const revokeToken = async (
  token: JwtPayload,
): Promise<IBlackListedTokens> => {
  if (!token.jti || !token._id) {
    throw new BadRequestError("Invalid token payload");
  }

  const blackListedTokenRepository = new BlackListedTokenRepository(
    BlackListedTokensModel,
  );

  const result = await blackListedTokenRepository.createNewDocument({
    tokenId: token.jti,
    expiresAt: new Date(token.exp ? token.exp * 1000 : Date.now() + 60000),
    userId: token._id,
  });
  if (!result) {
    throw new BadRequestError("failed to revoke this token");
  }

  return result;
};

// create tokens
export const createCredentials = (user: IUser) => {
  const jwtid = randomUUID();
  const accessToken = generateToken({
    payload: { _id: user._id, role: user.role },
    secret: process.env.USER_JWT_SECRET as string,
    options: {
      expiresIn: Number(process.env.ACCESS_TOKEN_EXPIRATION_TIME),
      jwtid,
    },
  });

  const refreshToken = generateToken({
    payload: { _id: user._id, role: user.role },
    secret: process.env.USER_REFRESH_JWT_SECRET as string,
    options: {
      expiresIn: Number(process.env.REFRESH_TOKEN_EXPIRATION_TIME),
      jwtid,
    },
  });
  return { accessToken, refreshToken };
};
