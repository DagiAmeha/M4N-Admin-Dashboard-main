import { Router } from "express";
import { AuthController } from "./auth.controller.js";
import { authMiddleware } from "./auth.middleware.js";
import { upload } from "../../middlewares/upload.js";

const router = Router();

// Public routes
router.post("/register", AuthController.register);
router.post("/session", AuthController.manageSession); // Add this line

// Protected routes (require authentication)
router.get("/profile", authMiddleware, AuthController.getProfile);
router.put(
  "/profile",
  authMiddleware,
  upload.single("profile_image"),
  AuthController.updateProfile,
);

router.get("/stats", authMiddleware, AuthController.getStats);

export default router;
