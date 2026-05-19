import mongoose, { Schema } from "mongoose";
import { IPurchase } from "./purchase.types.js";

const PurchaseSchema = new Schema<IPurchase>(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    book: {
      type: Schema.Types.ObjectId,
      ref: "Book",
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [0, "Purchase amount cannot be negative."],
    },
    paymentRef: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["pending", "completed", "failed"],
      default: "pending",
      index: true,
    },
    paidAt: { type: Date },
  },
  { timestamps: true },
);

PurchaseSchema.virtual("user", {
  ref: "User",
  localField: "userId",
  foreignField: "firebaseUid",
  justOne: true,
});

PurchaseSchema.set("toObject", { virtuals: true });
PurchaseSchema.set("toJSON", { virtuals: true });

export default mongoose.model("Purchase", PurchaseSchema);
