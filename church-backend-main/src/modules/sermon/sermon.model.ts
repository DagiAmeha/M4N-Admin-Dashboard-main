import mongoose, { Schema } from "mongoose";
import { CategoryDocument, SermonDocument } from "./sermon.types.js";

const sermonSchema = new Schema<SermonDocument>(
  {
    title: {
      type: String,
      required: [true, "Title is required."],
      trim: true,
      minlength: [3, "Title is too short! Minimum 3 characters required."],
      maxlength: [200, "Title is too long! Maximum 200 characters allowed."],
    },
    pastor_name: {
      type: String,
      required: [true, "Pastor name is required."],
      trim: true,
      maxlength: [
        120,
        "Pastor name is too long! Maximum 120 characters allowed.",
      ],
    },
    date: {
      type: Date,
      required: [true, "Date is required."],
      validate: {
        validator: function (value: Date) {
          return value <= new Date();
        },
        message: "Date cannot be in the future.",
      },
      index: true,
    },
    slug: {
      type: String,
      unique: true,
      index: true,
      trim: true,
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    description: {
      type: String,
      maxlength: [
        2000,
        "Description is too long! Maximum 2000 characters allowed.",
      ],
    },
    cover_image: { type: String, required: true },
    audio_file: { type: String },
    is_premium: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true },
);

const categorySchema = new Schema<CategoryDocument>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: [
        2,
        "Category name is too short! Minimum 2 characters required.",
      ],
      maxlength: [
        100,
        "Category name is too long! Maximum 100 characters allowed.",
      ],
    },
    imageUrl: { type: String, required: true },
    description: {
      type: String,
      maxlength: [
        2000,
        "Description is too long! Maximum 2000 characters allowed.",
      ],
    },
  },
  { timestamps: true },
);

export const SermonModel = mongoose.model<SermonDocument>(
  "Sermon",
  sermonSchema,
);

export const CategoryModel = mongoose.model<CategoryDocument>(
  "Category",
  categorySchema,
);
