import { User } from "./user.model.js";
import {
  IUserDocument,
  IUserResponse,
  UpdateProfileInput,
} from "./user.types.js";

export class UserService {
  /**
   * Find user by firebase UID (without password)
   */
  // user.service.ts

  static async getAllUsers(
    options: { page?: number; limit?: number } = {},
  ): Promise<{ users: IUserResponse[]; total: number }> {
    const { page = 1, limit = 10 } = options;
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments({}),
    ]);

    return { users: users.map(UserService.toResponse), total };
  }

  /**
   * Find user by email (includes password for auth)
   */
  static async findByEmail(email: string): Promise<IUserDocument | null> {
    return User.findOne({ email });
  }

  /**
   * Find user by username
   */
  static async findByUsername(username: string): Promise<IUserDocument | null> {
    return User.findOne({ username });
  }

  /**
   * Find user by firebase UID
   */
  static async findByFirebaseUid(firebaseUid: string | undefined) {
    return User.findOne({ firebaseUid });
  }

  /**
   * Create a new user
   */
  static async create(userData: {
    id?: string;
    username: string;
    email: string;
    password: string;
    phone_number: string;
    profile_image?: string;
  }): Promise<IUserDocument> {
    const user = new User(userData);
    return user.save();
  }

  /**
   * Update user profile
   */
  static async updateProfile(
    userId: string,
    updateData: UpdateProfileInput,
  ): Promise<IUserDocument | null> {
    return User.findOneAndUpdate({ firebaseUid: userId }, updateData, {
      new: true,
      runValidators: true,
    });
  }

  /**
   * Add FCM token for a user without duplicates
   */
  static async addFcmToken(userId: string, token: string): Promise<void> {
    await User.updateOne(
      { firebaseUid: userId },
      { $addToSet: { fcmTokens: token } },
    );
  }

  /**
   * Remove a stale/invalid FCM token from all users
   */
  static async removeFcmToken(token: string): Promise<void> {
    await User.updateMany(
      { fcmTokens: token },
      { $pull: { fcmTokens: token } },
    );
  }

  /**
   * Format user for response (strips sensitive data)
   */
  static toResponse(user: IUserDocument): IUserResponse {
    return {
      firebaseUid: user.firebaseUid,
      username: user.username,
      email: user.email,
      role: user.role,
      is_premium: user.is_premium,
      premium_until: user.premium_until,
      profile_image: user.profile_image,
      phone_number: user.phone_number,
      total_donations: user.total_donations,
      fcmTokens: user.fcmTokens,
      createdAt: user.createdAt,
    };
  }
}
