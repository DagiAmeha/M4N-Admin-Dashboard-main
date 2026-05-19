import mongoose, { Schema } from "mongoose";
import { IEventDocument } from "./event.types.js";

const eventSchema = new Schema<IEventDocument>(
  {
    title: {
      type: String,
      required: [true, "Title is required."],
      minlength: [3, "Title must be at least 3 characters long"],
    },
    description: {
      type: String,
      required: [true, "Description is required."],
    },
    date_time: {
      type: Date,
      required: [true, "Date and time is required."],
      validate: {
        validator: function (value: Date) {
          return value > new Date();
        },
        message: "Event date and time must be in the future.",
      },
    },
    location: {
      type: String,
      required: [true, "Location is required."],
    },
    cover_image: {
      type: String,
      required: false,
    },
    registration_count: {
      type: Number,
      default: 0,
      min: [0, "Registration count cannot be negative."],
    },
    is_full: {
      type: Boolean,
      default: false,
    },
    allows_registration: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

// Indexes for performance
eventSchema.index({ date_time: 1 });
eventSchema.index({ title: "text" }); // Text index for title search

export const Event = mongoose.model<IEventDocument>("Event", eventSchema);
