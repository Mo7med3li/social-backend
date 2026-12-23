import { JwtPayload } from "jsonwebtoken";
import { IUser } from "../../common/interfaces/user.interface";

declare module "express-serve-static-core" {
  interface Request {
    loggedInUser?: {
      user: IUser;
      token: JwtPayload;
    };
  }
}
