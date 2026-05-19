import mongoose, { Schema, model } from "mongoose";
import { ISubscription, SubscriptionStatus } from "./subscription.types.js";

const subscriptionSchema = new Schema<ISubscription>(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },

    plan: {
      type: Schema.Types.ObjectId,
      ref: "SubscriptionPlan",
      required: true,
      index: true,
    },

    status: {
      type: String,
      enum: Object.values(SubscriptionStatus),
      required: true,
      default: SubscriptionStatus.PENDING,
      index: true,
    },

    paymentRef: {
      type: String,
      required: true,
      unique: true, // prevents duplicate webhook activation
      index: true,
    },

    amount: {
      type: Number,
      required: true,
      min: [0, "Subscription amount cannot be negative."],
    },

    startDate: {
      type: Date,
      required: function (this: mongoose.Document & ISubscription) {
        return this.status === SubscriptionStatus.ACTIVE;
      },
      index: true,
    },

    endDate: {
      type: Date,
      validate: {
        // explicitly type `this` so TypeScript knows it's a document
        validator: function (
          this: mongoose.Document & ISubscription,
          value: Date,
        ) {
          // 'this' refers to the document
          return !this.startDate || value > this.startDate;
        },
        message: "endDate must be after startDate",
      },
    },
  },
  {
    timestamps: true,
  },
);

// virtual to allow populating a Firebase-based user
subscriptionSchema.virtual("user", {
  ref: "User",
  localField: "userId",
  foreignField: "firebaseUid",
  justOne: true,
});

// ensure virtuals are included when converting to JSON/objects
subscriptionSchema.set("toObject", { virtuals: true });
subscriptionSchema.set("toJSON", { virtuals: true });

const Subscription = model<ISubscription>("Subscription", subscriptionSchema);

export default Subscription;
