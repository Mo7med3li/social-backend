import type { Request, Response } from "express";
import { OAuth2Client, type TokenPayload } from "google-auth-library";
import { JwtPayload } from "jsonwebtoken";
import { UpdateQuery } from "mongoose";
import { UserModel } from "../../../DB/models/user.model";
import { UserRepository } from "../../../DB/repos/user.repo";
import {
  LOGOUT_FLAGS,
  OTP_TYPES_ENUM,
  PROVIDERS_ENUM,
} from "../../../common/enums/user.enums";
import { IUser } from "../../../common/interfaces/user.interface";
import {
  sendConfirmEmail,
  sendForgotPasswordEmail,
} from "../../../utils/email/send-otp";
import { generateOtp } from "../../../utils/otps";
import {
  ApplicationError,
  BadRequestError,
  NotFoundError,
} from "../../../utils/response/error.response";
import {
  compareHash,
  generateHash,
} from "../../../utils/security/hashing.security";
import {
  createCredentials,
  revokeToken,
} from "../../../utils/security/token.util";
import {
  IConfirmEmailType,
  IForgotPasswordType,
  ILoginType,
  ILogoutType,
  IRegisterType,
  IResendEmailOtpConfirmationType,
  IResetPasswordType,
} from "../schema/auth.validation";

class AuthenticationService {
  private userRepo = new UserRepository(UserModel);
  // verify google account
  private async verifyGoogleAccount(idToken: string): Promise<TokenPayload> {
    const client = new OAuth2Client();

    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.WEB_CLIENT_ID?.split(",") || [],
    });
    const payload = ticket.getPayload();

    if (!payload?.email_verified) {
      throw new BadRequestError("failed to verify this account ");
    }
    return payload;
  }

  // login with gmail
  loginWithGmail = async (req: Request, res: Response): Promise<Response> => {
    const { idToken } = req.body;

    const { email } = await this.verifyGoogleAccount(idToken);

    const user = await this.userRepo.findUser({
      filter: {
        email: email!,
        provider: PROVIDERS_ENUM.GOOGLE,
      },
    });

    if (!user) {
      throw new NotFoundError("user not found or login with another provider");
    }

    user.changeCredentialTime = undefined;
    await user.save();

    const { accessToken, refreshToken } = createCredentials(user);
    return res.status(200).json({
      message: "user logged in successfully",
      accessToken,
      refreshToken,
    });
  };

  // Sign up with gmail
  signupWithGmail = async (req: Request, res: Response): Promise<Response> => {
    const { idToken } = req.body;

    const { email, email_verified, picture, given_name, family_name } =
      await this.verifyGoogleAccount(idToken);

    const user = await this.userRepo.findUser({
      filter: {
        email: email!,
      },
    });

    if (user) {
      if (user.provider === PROVIDERS_ENUM.GOOGLE) {
        return await this.loginWithGmail(req, res);
      } else {
        throw new ApplicationError(
          "email already exists , use another email",
          409,
        );
      }
    }

    const newUser = await this.userRepo.createNewDocument({
      firstName: given_name!,
      lastName: family_name!,
      email: email!,
      profilePicture: picture!,
      isVerified: email_verified!,
      provider: PROVIDERS_ENUM.GOOGLE,
    });
    if (!newUser) {
      throw new BadRequestError(
        "failed to signup with gmail , please try again ",
      );
    }

    const { accessToken, refreshToken } = createCredentials(newUser);
    return res.status(201).json({
      message: "user created successfully",
      accessToken,
      refreshToken,
    });
  };

  // register user
  register = async (req: Request, res: Response): Promise<Response> => {
    const {
      firstName,
      lastName,
      email,
      password,
      gender,
      phoneNumber,
      DOB,
    }: IRegisterType = req.body;

    const isUserExist = await this.userRepo.findUser({
      filter: { email },
      projection: "email",
    });
    if (isUserExist) {
      throw new ApplicationError("User already exists", 409);
    }

    const otpValue = generateOtp();
    try {
      await sendConfirmEmail({
        to: email,
        subject: "Confirmation Email",
        otp: otpValue,
        userName: firstName,
      });
    } catch {
      throw new ApplicationError(
        "User created but failed to send confirmation email. Please resend OTP.",
        502,
      );
    }

    const otp = {
      code: await generateHash({ plainText: otpValue }),
      expiresAt: Date.now() + 300000, // 5 minutes
      type: OTP_TYPES_ENUM.CONFIRMATION,
      blockedUntil: Date.now() + 60000, // 1 minute
    };

    const newUser = await this.userRepo.createNewDocument({
      firstName,
      lastName,
      email,
      password,
      gender,
      OTPS: [otp],
      phoneNumber,
      DOB: new Date(DOB),
    });

    return res.status(201).json({
      message: "User registered successfully",
      user: newUser,
    });
  };

  // confirm email
  confirmEmail = async (req: Request, res: Response): Promise<Response> => {
    const { email, otp }: IConfirmEmailType = req.body;
    const user = await this.userRepo.findUser({
      filter: { email, isVerified: false },
    });

    const isOtpValid = user.OTPS?.some(
      async (otpItem) =>
        otpItem.type === OTP_TYPES_ENUM.CONFIRMATION &&
        (await compareHash({ plainText: otp, hash: otpItem.code })) &&
        otpItem.expiresAt > Date.now(),
    );
    if (!isOtpValid) {
      throw new BadRequestError("Invalid OTP or OTP expired");
    }
    await this.userRepo.updateOneDocument(
      { email },
      {
        $set: { isVerified: true },
        $pull: { OTPS: { type: OTP_TYPES_ENUM.CONFIRMATION } },
      },
    );
    return res.status(200).json({ message: "Email confirmed successfully" });
  };

  // resend email — arrow so Express keeps `this` (class instance)
  resendEmailOtpConfirmation = async (
    req: Request,
    res: Response,
  ): Promise<Response> => {
    const { email }: IResendEmailOtpConfirmationType = req.body;

    const user = await this.userRepo.findUser({
      filter: { email, isVerified: false },
    });
    const userEmailOtp = user.OTPS?.find(
      (otpItem) => otpItem.type === OTP_TYPES_ENUM.CONFIRMATION,
    )!;
    if (userEmailOtp?.blockedUntil! > Date.now()) {
      throw new BadRequestError(
        `OTP is blocked, please try again later try after ${Math.ceil((userEmailOtp.blockedUntil! - Date.now()) / 1000)} seconds`,
      );
    }

    const otpValue = generateOtp();
    try {
      await sendConfirmEmail({
        to: email,
        subject: "Confirmation Email",
        otp: otpValue,
        userName: user.firstName,
      });
      const newOtp = {
        code: generateHash({ plainText: otpValue }),
        expiresAt: Date.now() + 300000, // 5 minutes
        type: OTP_TYPES_ENUM.CONFIRMATION,
        blockedUntil: Date.now() + 60000, // 1 minute
      };

      await this.userRepo.updateOneDocument({ email }, { OTPS: [newOtp] });
    } catch {
      throw new ApplicationError(
        "Failed to send confirmation email. Please try again later.",
        502,
      );
    }

    return res.status(200).json({ message: "OTP sent successfully" });
  };

  // login user
  login = async (req: Request, res: Response): Promise<Response> => {
    const { email, password }: ILoginType = req.body;

    const user = await this.userRepo.findUser({
      filter: { email, provider: PROVIDERS_ENUM.LOCAL },
      projection: "-OTPS",
    });
    if (!user.isVerified) {
      throw new ApplicationError(
        "email not verified , please verify your email",
        400,
      );
    }
    if (user.isDeactivated) {
      throw new ApplicationError(
        "account is deactivated, please contact admin to activate your account",
        400,
      );
    }
    const isPasswordValid = await compareHash({
      plainText: password,
      hash: user.password,
    });
    if (!isPasswordValid) {
      throw new ApplicationError("invalid email or password", 400);
    }
    const { password: _, ...userData } = user.toObject();
    const { accessToken, refreshToken } = createCredentials(user);
    user.changeCredentialTime = undefined;
    await user.save();
    return res.status(200).json({
      message: "Login successful",
      user: userData,
      accessToken,
      refreshToken,
    });
  };

  // logout user
  logout = async (req: Request, res: Response) => {
    const token = req.loggedInUser?.token;
    const { flag }: ILogoutType = req.body;
    let statusCode = 200;

    if (!token?.jti) {
      throw new ApplicationError("Unauthorized, invalid token", 401);
    }
    const update: UpdateQuery<IUser> = {};
    switch (flag) {
      case LOGOUT_FLAGS.ALl:
        update.changeCredentialTime = new Date();
        break;
      default:
        await revokeToken(req.loggedInUser?.token as JwtPayload);
        statusCode = 201;
        break;
    }
    await this.userRepo.updateOneDocument(
      {
        _id: req.loggedInUser?.user._id!,
      },
      update,
    );

    return res.status(statusCode).json({
      message: "logged out successfully",
    });
  };

  // forgot password
  forgotPassword = async (req: Request, res: Response): Promise<Response> => {
    const { email }: IForgotPasswordType = req.body;
    const user = await this.userRepo.findUser({
      filter: { email, provider: PROVIDERS_ENUM.LOCAL },
    });
    const userEmailOtp = user.OTPS?.find(
      (otpItem) => otpItem.type === OTP_TYPES_ENUM.PASSWORD_RESET,
    )!;
    if (userEmailOtp?.blockedUntil! > Date.now()) {
      throw new BadRequestError(
        `OTP is blocked, please try again later try after ${Math.ceil((userEmailOtp.blockedUntil! - Date.now()) / 1000)} seconds`,
      );
    }

    const otpValue = generateOtp();
    try {
      await sendForgotPasswordEmail({
        to: email,
        subject: "Forgot Password",
        otp: otpValue,
        userName: user.firstName,
      });
      const newOtp = {
        code: generateHash({ plainText: otpValue }),
        expiresAt: Date.now() + 300000, // 5 minutes
        type: OTP_TYPES_ENUM.PASSWORD_RESET,
        blockedUntil: Date.now() + 60000, // 1 minute
      };
      await this.userRepo.updateOneDocument({ email }, { OTPS: [newOtp] });
    } catch {
      throw new ApplicationError("Failed to send forgot password email", 502);
    }
    return res
      .status(200)
      .json({ message: "Forgot password email sent successfully" });
  };

  // confirm password reset otp
  PasswordReset = async (req: Request, res: Response): Promise<Response> => {
    const { email, newPassword, otp }: IResetPasswordType = req.body;
    const user = await this.userRepo.findUser({
      filter: { email, provider: PROVIDERS_ENUM.LOCAL },
    });
    const userEmailOtp = user.OTPS?.find(
      (otpItem) => otpItem.type === OTP_TYPES_ENUM.PASSWORD_RESET,
    )!;
    if (!userEmailOtp) {
      throw new BadRequestError("Invalid OTP, please generate new OTP");
    }

    if (userEmailOtp.expiresAt! < Date.now()) {
      throw new BadRequestError("OTP expired , please generate new OTP");
    }
    if (!compareHash({ plainText: otp, hash: userEmailOtp.code })) {
      throw new BadRequestError("Invalid OTP , please generate new OTP");
    }
    const hashedNewPassword = generateHash({ plainText: newPassword });
    await this.userRepo.updateOneDocument(
      { email },
      {
        $set: { password: hashedNewPassword },
        $pull: { OTPS: { type: OTP_TYPES_ENUM.PASSWORD_RESET } },
      },
    );
    return res
      .status(200)
      .json({ message: "Forgot password OTP confirmed successfully" });
  };

  // refresh Token
  refreshToken = async (req: Request, res: Response): Promise<Response> => {
    const accessExpiresIn = Number(process.env.ACCESS_TOKEN_EXPIRATION_TIME);
    const refreshExpiresIn = Number(process.env.REFRESH_TOKEN_EXPIRATION_TIME);
    if (
      !Number.isFinite(accessExpiresIn) ||
      !Number.isFinite(refreshExpiresIn)
    ) {
      throw new ApplicationError("Invalid token expiration configuration", 500);
    }

    const { user, token } = req.loggedInUser!;
    await revokeToken(token);

    const { accessToken, refreshToken } = createCredentials(user);

    return res.status(200).json({
      message: "token refresh successfully",
      accessToken,
      refreshToken,
    });
  };
}

export default new AuthenticationService();
