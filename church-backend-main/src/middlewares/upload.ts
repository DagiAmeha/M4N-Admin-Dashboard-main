import multer from "multer";
import {
  isPrivateUploadField,
  uniqueUploadFilename,
  UPLOADS_PRIVATE_DIR,
  UPLOADS_PUBLIC_DIR,
} from "../utils/media.js";

const storage = multer.diskStorage({
  destination: (_req, file, cb) => {
    const dir = isPrivateUploadField(file.fieldname)
      ? UPLOADS_PRIVATE_DIR
      : UPLOADS_PUBLIC_DIR;
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    cb(null, uniqueUploadFilename(file.originalname));
  },
});

export const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024,
  },
});
