import fs from "fs";
import path from "path";
import { ENV } from "../config/env.js";

export const UPLOADS_ROOT = path.join(process.cwd(), "uploads");
export const UPLOADS_PUBLIC_DIR = path.join(UPLOADS_ROOT, "public");
export const UPLOADS_PRIVATE_DIR = path.join(UPLOADS_ROOT, "private");

const PRIVATE_BOOK_FIELDS = new Set([
  "file",
  "book_file",
  "bookFile",
]);

export function ensureUploadDirectories(): void {
  for (const dir of [UPLOADS_PUBLIC_DIR, UPLOADS_PRIVATE_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function isPrivateUploadField(fieldname: string): boolean {
  return PRIVATE_BOOK_FIELDS.has(fieldname);
}

export function uniqueUploadFilename(originalname: string): string {
  const ext = path.extname(originalname).toLowerCase();
  const base = path
    .basename(originalname, ext)
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 80);
  return `${Date.now()}-${base || "file"}${ext}`;
}

export function publicUploadUrl(filename: string): string {
  const base = ENV.PUBLIC_UPLOAD_BASE_URL.replace(/\/$/, "");
  return `${base}/uploads/${filename}`;
}

export function toStoredPublicUrl(file: Express.Multer.File): string {
  return publicUploadUrl(file.filename);
}

export function toStoredPrivateFilename(file: Express.Multer.File): string {
  return file.filename;
}

export function isCloudinaryUrl(value: string): boolean {
  return value.includes("res.cloudinary.com");
}

export function resolvePrivateBookFilePath(storedValue: string): string {
  const filename = storedValue.includes("/")
    ? path.basename(storedValue)
    : storedValue;
  return path.join(UPLOADS_PRIVATE_DIR, filename);
}

export function bookDownloadPath(bookId: string): string {
  const base = ENV.API_BASE_URL.replace(/\/$/, "");
  return `${base}/api/books/download/${bookId}`;
}
