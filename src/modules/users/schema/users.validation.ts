import { z } from "zod";
import {
  FRIENDSHIP_STATUS_ENUM,
  PASSWORD_ENUM,
} from "../../../common/enums/user.enums";
import { generalFieldsSchema } from "../../../common/schema/general-fields.schema";
export const sendFriendRequestSchema = {
  params: z.object({
    userId: generalFieldsSchema.id,
  }),
};

export const responseFriendRequestSchema = {
  body: z.object({
    response: z.enum([
      FRIENDSHIP_STATUS_ENUM.ACCEPTED,
      FRIENDSHIP_STATUS_ENUM.REJECTED,
    ]),
  }),
  params: z.object({
    requestId: generalFieldsSchema.id,
  }),
};

export const updateProfileSchema = {
  body: z
    .object({
      firstName: generalFieldsSchema.firstName.optional(),
      lastName: generalFieldsSchema.lastName.optional(),
      gender: generalFieldsSchema.gender.optional(),
      phoneNumber: generalFieldsSchema.phoneNumber.optional(),
      DOB: generalFieldsSchema.DOB.optional(),
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
      message: "At least one field must be provided",
    }),
};
export type updateProfileFieldsType = z.infer<typeof updateProfileSchema.body>;

export const updatePasswordSchema = {
  body: z
    .object({
      oldPassword: generalFieldsSchema.password,
      password: generalFieldsSchema.password,
      confirmPassword: generalFieldsSchema.confirmPassword,
      flag: z.enum(PASSWORD_ENUM).default(PASSWORD_ENUM.STAY_LOGGED_IN),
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

export type updatePasswordFieldsType = z.infer<
  typeof updatePasswordSchema.body
>;

// unfriend schema
export const unfriendSchema = {
  params: z.object({
    friendId: generalFieldsSchema.id,
  }),
};

export const createGroupSchema = {
  body: z.object({
    name: generalFieldsSchema.firstName,
    membersIds: z.array(generalFieldsSchema.id),
  }),
};

export type createGroupFieldsType = z.infer<typeof createGroupSchema.body>;
