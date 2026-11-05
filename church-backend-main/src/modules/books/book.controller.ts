import fs from "fs";
import path from "path";
import { Request, Response } from "express";
import cloudinary from "../../config/cloudinary.js";
import BookService from "./book.service.js";
import {
  bookDownloadPath,
  isCloudinaryUrl,
  resolvePrivateBookFilePath,
  toStoredPrivateFilename,
  toStoredPublicUrl,
} from "../../utils/media.js";

const extractCloudinaryPublicId = (url: string): string => {
  if (!url) return "";
  const folderMatch = url.match(/books\/files\/[^.]+/);
  if (folderMatch) return folderMatch[0];
  const parts = url.split("/");
  return parts[parts.length - 1].split(".")[0];
};

const getLegacyCloudinaryBookUrl = (fileUrl: string): string => {
  const publicId = extractCloudinaryPublicId(fileUrl);
  return cloudinary.utils.private_download_url(publicId, "pdf", {
    resource_type: "image",
    type: "authenticated",
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    attachment: false,
  });
};

export class BookController {
  static async getBooks(req: Request, res: Response) {
    try {
      const books = await BookService.getAllBooks();
      res.json({ success: true, data: books });
    } catch {
      res.status(500).json({ success: false });
    }
  }

  static async getBook(req: Request, res: Response) {
    try {
      const book = await BookService.getBookById(req.params.bookId);

      if (!book) {
        return res.status(404).json({ message: "Book not found" });
      }

      res.json({ success: true, data: book });
    } catch {
      res.status(500).json({ success: false });
    }
  }

  static async createBook(req: Request, res: Response) {
    try {
      const files = req.files as
        | {
            coverImage?: Express.Multer.File[];
            file?: Express.Multer.File[];
          }
        | undefined;

      const coverImage = files?.coverImage
        ? toStoredPublicUrl(files.coverImage[0])
        : req.body.coverImage;
      const fileUrl = files?.file
        ? toStoredPrivateFilename(files.file[0])
        : req.body.fileUrl || req.body.file;

      if (!coverImage || !fileUrl) {
        return res.status(400).json({
          success: false,
          message: "Both cover image and book file are required",
        });
      }

      const book = await BookService.createBook({
        ...req.body,
        coverImage,
        fileUrl,
      });

      res.status(201).json({ success: true, data: book });
    } catch (error) {
      res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Book creation failed",
      });
    }
  }

  static async readBook(req: Request, res: Response) {
    try {
      const userId = req.userId;
      const bookId = req.params.bookId;

      const canRead = await BookService.canUserReadBook(userId, bookId);

      if (!canRead) {
        return res.status(403).json({
          message: "You must purchase this book first",
        });
      }

      const book = await BookService.getBookByIdToRead(bookId);

      if (!book?.fileUrl) {
        return res.status(404).json({ message: "Book file not found" });
      }

      if (isCloudinaryUrl(book.fileUrl)) {
        return res.json({
          success: true,
          fileUrl: getLegacyCloudinaryBookUrl(book.fileUrl),
        });
      }

      res.json({
        success: true,
        fileUrl: bookDownloadPath(String(book._id)),
      });
    } catch (error) {
      console.error("Read Error:", error);
      res.status(500).json({ success: false });
    }
  }

  static async downloadBook(req: Request, res: Response) {
    try {
      const userId = req.userId;
      const bookId = req.params.id;

      const canRead = await BookService.canUserReadBook(userId, bookId);

      if (!canRead) {
        return res.status(403).json({
          success: false,
          message: "You must purchase this book first",
        });
      }

      const book = await BookService.getBookByIdToRead(bookId);

      if (!book?.fileUrl) {
        return res.status(404).json({
          success: false,
          message: "Book file not found",
        });
      }

      if (isCloudinaryUrl(book.fileUrl)) {
        return res.redirect(getLegacyCloudinaryBookUrl(book.fileUrl));
      }

      const absolutePath = path.resolve(resolvePrivateBookFilePath(book.fileUrl));

      if (!fs.existsSync(absolutePath)) {
        return res.status(404).json({
          success: false,
          message: "Book file is missing on the server",
        });
      }

      res.setHeader("Content-Type", "application/pdf");
      res.sendFile(absolutePath);
    } catch (error) {
      console.error("Download Error:", error);
      res.status(500).json({ success: false, message: "Download failed" });
    }
  }

  static async updateBook(req: Request, res: Response) {
    try {
      const files = req.files as
        | {
            coverImage?: Express.Multer.File[];
            file?: Express.Multer.File[];
          }
        | undefined;

      const payload: Record<string, unknown> = { ...req.body };

      if (files?.coverImage) {
        payload.coverImage = toStoredPublicUrl(files.coverImage[0]);
      }
      if (files?.file) {
        payload.fileUrl = toStoredPrivateFilename(files.file[0]);
      }

      const book = await BookService.updateBook(req.params.id, payload);

      if (!book) {
        return res.status(404).json({ message: "Book not found" });
      }

      res.json({ success: true, data: book });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "Book update failed",
      });
    }
  }

  static async deleteBook(req: Request, res: Response) {
    try {
      const book = await BookService.deleteBook(req.params.id);

      if (!book) {
        return res.status(404).json({ message: "Book not found" });
      }

      res.json({ success: true });
    } catch {
      res.status(500).json({ success: false });
    }
  }
}
