import {
  Model,
  ProjectionType,
  QueryFilter,
  QueryOptions,
  Types,
  UpdateQuery,
} from "mongoose";

export abstract class BaseRepository<T> {
  constructor(private readonly model: Model<T>) {}

  //   Create a new document
  async createNewDocument(document: Partial<T>): Promise<T> {
    return await this.model.create(document);
  }
  //   Insert many documents
  async insertManyDocuments(document: Array<Partial<T>>): Promise<T[]> {
    return (await this.model.insertMany(document)) as T[];
  }

  //   Find one document
  async findOneDocument(
    filter: QueryFilter<T>,
    projection?: ProjectionType<T>,
    options?: QueryOptions<T>,
  ): Promise<T | null> {
    return await this.model
      .findOne(filter, projection, options)
      .lean(options?.lean ?? false);
  }

  //   Find all documents
  async findAllDocuments(
    filter: QueryFilter<T>,
    projection?: ProjectionType<T>,
    options?: QueryOptions<T>,
  ): Promise<T[]> {
    return await this.model.find(filter || {}, projection, options);
  }

  //   Find document by id
  async findDocumentById(
    id: Types.ObjectId,
    projection?: ProjectionType<T>,
    options?: QueryOptions<T>,
  ): Promise<T | null> {
    return await this.model.findById(id, projection, options);
  }

  //   Update one document
  async updateOneDocument(
    filter: QueryFilter<T>,
    update: UpdateQuery<T>,
    options?: QueryOptions<T>,
  ): Promise<T | null> {
    return await this.model.findOneAndUpdate(filter, update, {
      new: true,
      ...options,
    });
  }

  //   Update many documents
  async updateManyDocuments() {}

  //   Delete one document
  async deleteOneDocument({ filter }: { filter: QueryFilter<T> }) {
    return await this.model.deleteOne(filter);
  }

  //   Delete many documents
  async deleteManyDocuments({ filter }: { filter: QueryFilter<T> }) {
    return await this.model.deleteMany(filter);
  }

  //   Find document and update
  async findDOcumentAndUpdate(
    filter: QueryFilter<T>,
    update: UpdateQuery<T>,
    options?: QueryOptions<T>,
  ): Promise<T | null> {
    return await this.model.findOneAndUpdate(filter, update, {
      new: true,
      ...options,
    });
  }

  //   Find document and delete
  async findDocumentAndDelete({
    filter,
    options,
  }: {
    filter: QueryFilter<T>;
    options?: QueryOptions<T>;
  }): Promise<T | null> {
    return await this.model.findOneAndDelete(filter, options);
  }
}
