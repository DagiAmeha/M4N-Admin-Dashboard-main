import mongoose, { Schema } from "mongoose";
import bcrypt from "bcrypt";
import { IUserDocument } from "./user.types.js";

const userSchema = new Schema<IUserDocument>(
  {
    firebaseUid: { type: String, required: true, unique: true },
    username: {
      type: String,
      required: [true, "Username is required"],
      unique: true,
      trim: true,
      minlength: [2, "Username must be at least 2 characters"],
      maxlength: [30, "Username cannot exceed 30 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    is_premium: {
      type: Boolean,
      default: false,
    },
    premium_until: Date,
    profile_image: {
      type: String,
      default: null,
    },
    phone_number: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
    },
    total_donations: {
      type: Number,
      default: 0,
      min: [0, "Donations cannot be negative"],
    },
    fcmTokens: {
      type: [String],
      default: [],
      set: (tokens: string[]) => [...new Set(tokens)],
    },
  },
  {
    timestamps: true,
  },
);

export const User = mongoose.model<IUserDocument>("User", userSchema);
