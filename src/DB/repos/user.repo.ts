import { Model, ProjectionType, QueryFilter, QueryOptions } from "mongoose";
import { IUser } from "../../common/interfaces/user.interface";
import { NotFoundError } from "../../utils/response/error.response";
import { BaseRepository } from "./base.repo";

export class UserRepository extends BaseRepository<IUser> {
  constructor(protected _userMode: Model<IUser>) {
    super(_userMode);
  }

  //   find user
  async findUser({
    filter,
    projection,
    options,
  }: {
    filter: QueryFilter<IUser>;
    projection?: ProjectionType<IUser>;
    options?: QueryOptions<IUser>;
  }): Promise<IUser> {
    const user = await this.findOneDocument(filter, projection, options);
    if (!user) {
      throw new NotFoundError("User not found", 404);
    }

    return user;
  }
}
