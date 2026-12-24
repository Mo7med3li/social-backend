import { model, Schema } from "mongoose";
import { FRIENDSHIP_STATUS_ENUM } from "../../common/enums/user.enums";
import { IFriendship } from "../../common/interfaces/user.interface";

export const FriendshipSchema = new Schema<IFriendship>({
  requester: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },
  recipient: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },
  status: {
    type: String,
    enum: FRIENDSHIP_STATUS_ENUM,
    default: FRIENDSHIP_STATUS_ENUM.PENDING,
  },
  deleted: {
    type: Boolean,
    default: false,
  },
});

export const FriendshipModel = model<IFriendship>(
  "Friendship",
  FriendshipSchema,
);
