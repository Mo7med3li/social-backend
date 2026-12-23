import { Router } from "express";
import authenticationService from "./services/auth.service";
import { authMiddleware } from "../../middlewares/auth.middleware";
import { validationMiddleware } from "../../middlewares/validation.middleware";
import * as authValidation from "./schema/auth.validation";

export const authRouter = Router();

authRouter.post(
  "/signup",
  validationMiddleware(authValidation.registerSchema),
  authenticationService.register,
);
authRouter.post(
  "/signup-gmail",
  validationMiddleware(authValidation.signupWithGmailSchema),
  authenticationService.signupWithGmail,
);
authRouter.patch(
  "/confirm-email",
  validationMiddleware(authValidation.confirmEmailSchema),
  authenticationService.confirmEmail,
);
authRouter.patch(
  "/resend-email-otp-confirmation",
  validationMiddleware(authValidation.resendEmailOtpConfirmationSchema),
  authenticationService.resendEmailOtpConfirmation,
);
authRouter.post(
  "/login",
  validationMiddleware(authValidation.loginSchema),
  authenticationService.login,
);
authRouter.post(
  "/logout",
  authMiddleware(),
  validationMiddleware(authValidation.logout),
  authenticationService.logout,
);
authRouter.post(
  "/refresh-token",
  authMiddleware("refresh"),
  authenticationService.refreshToken,
);
authRouter.post(
  "/forgot-password-otp",
  validationMiddleware(authValidation.forgotPasswordSchema),
  authenticationService.forgotPassword,
);
authRouter.patch(
  "/password-reset",
  validationMiddleware(authValidation.resetPasswordSchema),
  authenticationService.PasswordReset,
);
