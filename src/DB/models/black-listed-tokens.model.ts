import { model, Schema } from "mongoose";
import { IBlackListedTokens } from "../../common/interfaces/user.interface";

const BlackListedTokensSchema = new Schema<IBlackListedTokens>(
  {
    tokenId: {
      type: String,
      required: true,
      unique: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
    userId: {
      type: Schema.Types.ObjectId,

      ref: "User",
      required: true,
    },
  },
  { timestamps: true },
);

export const BlackListedTokensModel = model<IBlackListedTokens>(
  "BlackListedTokens",
  BlackListedTokensSchema,
);
