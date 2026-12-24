import { model, Schema } from "mongoose";
import {
  GENDER_ENUM,
  OTP_TYPES_ENUM,
  PROVIDERS_ENUM,
  ROLES_ENUM,
} from "../../common/enums/user.enums";
import { IUser } from "../../common/interfaces/user.interface";
import { generateHash } from "../../utils/security/hashing.security";
import {
  decryption,
  encryption,
} from "../../utils/security/encryption.security";

const userSchema = new Schema<IUser>(
  {
    firstName: {
      type: String,
      required: true,
      minlength: [3, "First name must be at least 3 characters long"],
    },
    lastName: {
      type: String,
      required: true,
      minlength: [3, "Last name must be at least 3 characters long"],
    },
    email: {
      type: String,
      required: true,
      index: {
        unique: true,
        name: "idx_email",
      },
    },
    password: {
      type: String,
      required: function (): boolean {
        return this.provider === PROVIDERS_ENUM.GOOGLE ? false : true;
      },
    },
    isVerified: { type: Boolean, default: false },
    phoneNumber: String,
    DOB: Date,
    isDeactivated: { type: Boolean, default: false },
    role: {
      type: String,
      enum: ROLES_ENUM,
      default: ROLES_ENUM.USER,
    },
    gender: {
      type: String,
      enum: GENDER_ENUM,
      default: GENDER_ENUM.MALE,
    },
    profilePicture: String,
    coverPicture: String,
    bio: String,
    provider: {
      type: String,
      enum: PROVIDERS_ENUM,
      default: PROVIDERS_ENUM.LOCAL,
    },
    isPublic: { type: Boolean, default: false },
    changeCredentialTime: Date,
    googleId: String,
    OTPS: [
      {
        type: { type: String, enum: OTP_TYPES_ENUM, required: true },
        code: {
          type: String,
          required: true,
          minlength: [6, "OTP code must be 6 characters long"],
        },
        expiresAt: { type: Date, default: Date.now() + 300000 }, // 5 minutes
        blockedUntil: { type: Date, default: null },
      },
    ],
  },
  { timestamps: true },
);

// document middleware
userSchema.pre("save", async function () {
  if (this.isModified("password")) {
    this.password = await generateHash({ plainText: this.password as string });
  }
  if (this.isModified("phoneNumber")) {
    this.phoneNumber = encryption({
      plainText: this.phoneNumber as string,
    });
  }
});

// query middleware
userSchema.pre("find", function () {
  // exclude password and OTPs from the response
  this.select("-password -OTPS");
});
userSchema.post(/^find/, function (doc) {
  // decrypt phone number (already plain after this — do not decrypt again in services)
  const decryptPhone = (user: IUser) => {
    if (!user?.phoneNumber) return;
    user.phoneNumber = decryption({
      cipherText: user.phoneNumber,
    });
  };

  if (Array.isArray(doc)) {
    doc.forEach(decryptPhone);
    return;
  }
  decryptPhone(doc);
});

//
userSchema.post("save", function (doc) {
  if (doc?.phoneNumber) {
    doc.phoneNumber = decryption({ cipherText: doc.phoneNumber });
  }
});
// delete user middleware
userSchema.post("findOneAndDelete", function () {});
export const UserModel = model<IUser>("User", userSchema);
