import { IFriendship } from "../../common/interfaces/user.interface";
import { FriendshipModel } from "../models/friendship.model";
import { BaseRepository } from "./base.repo";

export class FriendshipRepository extends BaseRepository<IFriendship> {
  constructor() {
    super(FriendshipModel);
  }
}
