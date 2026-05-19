import mongoose, { Schema, model } from "mongoose";
import { IDonation } from "./donation.types.js";

const donationSchema = new Schema<IDonation>(
  {
    userId: { type: String, required: true },

    amount: {
      type: Number,
      required: true,
      min: [0, "Donation amount cannot be negative."],
    },
    reason: {
      type: String,
      enum: ["Gift", "Tithe", "other"],
      required: false,
    },
    currency: {
      type: String,
      default: "ETB",
    },

    paymentRef: {
      type: String,
      required: true,
      unique: true,
    },

    firstName: {
      type: String,
      required: [true, "First name is required."],
      minlength: [1, "First name can not be empty."],
    },

    lastName: {
      type: String,
      required: [true, "Last name is required."],
      minlength: [1, "Last name can not be empty."],
    },
    email: {
      type: String,
      required: [true, "Email is required."],
    },
    message: {
      type: String,
      maxlength: [200, "Message is too long! Keep it under 200 characters."],
    },

    status: {
      type: String,
      enum: ["pending", "completed", "failed"],
      default: "pending",
    },

    paidAt: { type: Date },
  },
  { timestamps: true },
);

donationSchema.virtual("user", {
  ref: "User",
  localField: "userId",
  foreignField: "firebaseUid",
  justOne: true,
});

donationSchema.set("toObject", { virtuals: true });
donationSchema.set("toJSON", { virtuals: true });

export const Donation = mongoose.model<IDonation>("Donation", donationSchema);
