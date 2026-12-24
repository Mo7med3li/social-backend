import { z } from "zod";
import { LOGOUT_FLAGS } from "../../../common/enums/user.enums";
import { generalFieldsSchema } from "../../../common/schema/general-fields.schema";

// register
export const registerSchema = {
  body: z
    .object({
      firstName: generalFieldsSchema.firstName,
      lastName: generalFieldsSchema.lastName,
      email: generalFieldsSchema.email,
      password: generalFieldsSchema.password,
      gender: generalFieldsSchema.gender,
      phoneNumber: generalFieldsSchema.phoneNumber,
      DOB: generalFieldsSchema.DOB,
      confirmPassword: generalFieldsSchema.confirmPassword,
    })
    .superRefine((data, ctx) => {
      if (data.password !== data.confirmPassword) {
        ctx.addIssue({
          code: "custom",
          message: "Password and confirm password do not match",
          path: ["confirmPassword"],
        });
      }
    }),
};
export type IRegisterType = z.infer<typeof registerSchema.body>;

// confirm email
export const confirmEmailSchema = {
  body: z.object({
    email: generalFieldsSchema.email,
    otp: generalFieldsSchema.otp,
  }),
};
export type IConfirmEmailType = z.infer<typeof confirmEmailSchema.body>;

// resend email OTP confirmation
export const resendEmailOtpConfirmationSchema = {
  body: z.object({
    email: generalFieldsSchema.email,
  }),
};
export type IResendEmailOtpConfirmationType = z.infer<
  typeof resendEmailOtpConfirmationSchema.body
>;

// login
export const loginSchema = {
  body: z.object({
    email: generalFieldsSchema.email,
    password: generalFieldsSchema.password,
  }),
};
export type ILoginType = z.infer<typeof loginSchema.body>;

// forgot password — email only; OTP is checked on /password-reset
export const forgotPasswordSchema = {
  body: resendEmailOtpConfirmationSchema.body,
};
export type IForgotPasswordType = z.infer<typeof forgotPasswordSchema.body>;

// reset password
export const resetPasswordSchema = {
  body: z
    .object({
      email: generalFieldsSchema.email,
      newPassword: generalFieldsSchema.password,
      confirmPassword: generalFieldsSchema.confirmPassword,
      otp: generalFieldsSchema.otp,
    })
    .superRefine((data, ctx) => {
      if (data.newPassword !== data.confirmPassword) {
        ctx.addIssue({
          code: "custom",
          message: "Password and confirm password do not match",
          path: ["confirmPassword"],
        });
      }
    }),
};
export type IResetPasswordType = z.infer<typeof resetPasswordSchema.body>;

// logout
export const logout = {
  body: z.object({
    flag: z.enum(LOGOUT_FLAGS).default(LOGOUT_FLAGS.ONLY),
  }),
};

export type ILogoutType = z.infer<typeof logout.body>;

export const signupWithGmailSchema = {
  body: z.object({
    idToken: z.string(),
  }),
};
