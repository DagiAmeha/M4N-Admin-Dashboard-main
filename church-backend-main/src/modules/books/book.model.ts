import mongoose from "mongoose";
import { IBook } from "./book.types.js";

const bookSchema = new mongoose.Schema<IBook>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: [3, "Title is too short! Minimum 3 characters required."],
      maxlength: [200, "Title is too long! Keep it under 200 characters."],
      index: true,
    },
    author: {
      type: String,
      required: true,
      trim: true,
      maxlength: [
        120,
        "Author name is too long! Keep it under 120 characters.",
      ],
    },
    price: {
      type: Number,
      required: true,
      min: [0, "Price cannot be negative."],
    },
    coverImage: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      required: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      maxlength: [
        2000,
        "Description is too long! Keep it under 2000 characters.",
      ],
    },
    fileUrl: {
      type: String,
      required: true, // private filename or legacy Cloudinary URL
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true },
);

export default mongoose.model("Book", bookSchema);
