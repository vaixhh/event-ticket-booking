import { UserDocument, UserModel } from '../models/UserModel.js';
import type { CreateUserInput, IUserRepository, UserRecord } from './interfaces/IUserRepository.js';

function mapUser(doc: UserDocument): UserRecord {
  return {
    id: doc._id.toString(),
    name: doc.name,
    email: doc.email,
    passwordHash: doc.passwordHash,
    role: doc.role,
    createdAt: doc.createdAt,
  };
}

/**
 * Mongoose-backed implementation of IUserRepository.
 */
export class MongooseUserRepository implements IUserRepository {
  async findByEmail(email: string): Promise<UserRecord | null> {
    const doc = await UserModel.findOne({ email: email.toLowerCase().trim() });
    return doc ? mapUser(doc) : null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    const doc = await UserModel.findById(id);
    return doc ? mapUser(doc) : null;
  }

  async create(input: CreateUserInput): Promise<UserRecord> {
    const doc = await UserModel.create({
      name: input.name,
      email: input.email.toLowerCase().trim(),
      passwordHash: input.passwordHash,
      role: input.role,
    });
    return mapUser(doc);
  }
}
