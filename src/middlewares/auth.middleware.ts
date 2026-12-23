import { NextFunction, Request, Response } from "express";
import { UserModel } from "../DB/models/user.model";
import { UserRepository } from "../DB/repos/user.repo";
import { ApplicationError } from "../utils/response/error.response";
import { verifyToken } from "../utils/security/token.util";
import { JwtPayload } from "jsonwebtoken";
import { BlackListedTokenRepository } from "../DB/repos/black-listed-token.repo";
import { BlackListedTokensModel } from "../DB/models/black-listed-tokens.model";

const userRepository = new UserRepository(UserModel);
const blackListedTokenRepository = new BlackListedTokenRepository(
  BlackListedTokensModel,
);

export const authMiddleware = (tokenType: "access" | "refresh" = "access") => {
  return async (req: Request, _: Response, next: NextFunction) => {
    const { authorization } = req.headers;

    if (!authorization) {
      throw new ApplicationError("Unauthorized, no token provided", 401);
    }

    const [prefix, token] = authorization.split(" ");
    if (prefix !== process.env.PREFIX) {
      throw new ApplicationError("Unauthorized, invalid token", 401);
    }

    if (!token) {
      throw new ApplicationError("Unauthorized, no token provided", 401);
    }

    const secret =
      tokenType === "refresh"
        ? (process.env.USER_REFRESH_JWT_SECRET as string)
        : (process.env.USER_JWT_SECRET as string);

    const decoded = verifyToken({
      token,
      secret,
    });

    if (!decoded._id || !decoded.jti) {
      throw new ApplicationError("Unauthorized, invalid token", 401);
    }
    // check for the token black listed or not
    const isTokenBlackListed = await blackListedTokenRepository.findOneDocument(
      {
        tokenId: decoded.jti,
      },
    );

    if (isTokenBlackListed) {
      throw new ApplicationError(
        "your session has been expired, please login again",
        401,
      );
    }

    const user = await userRepository.findDocumentById(
      decoded._id,
      "-password",
    );

    if (!user) {
      throw new ApplicationError("Unauthorized, user not found", 401);
    }
    // check of the token expires or not
    if (
      (user.changeCredentialTime?.getTime() || 0) >
      (decoded.iat || 0) * 1000
    ) {
      throw new ApplicationError(
        "your session has been expired, please login again",
        401,
      );
    }

    req.loggedInUser = {
      user,
      token: decoded as JwtPayload,
    };
    next();
  };
};

export const authorizationMiddleware = (allowedRoles: string[]) => {
  return async (req: Request, _: Response, next: NextFunction) => {
    const user = req.loggedInUser?.user;
    if (!user) {
      throw new ApplicationError("Unauthorized, user not found", 401);
    }
    if (!allowedRoles.includes(user.role)) {
      throw new ApplicationError("Unauthorized, user not authorized", 403);
    }
    next();
  };
};
