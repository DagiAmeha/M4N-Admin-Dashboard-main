import { Router } from "express";
import { UserController } from "./user.controller.js";
import { adminOnly } from "../../middlewares/admin.middleware.js";
import { authMiddleware } from "../auth/auth.middleware.js";

const router = Router();

/**
 * categories routes:
 * GET /categories - list all categories
 * POST /categories - create a new category (admin only)
 * PUT /categories/:id - update a category (admin only)
 * DELETE /categories/:id - delete a category (admin only)
 */

router.get("/", authMiddleware, adminOnly, UserController.getAllUsers);
router.get("/me", authMiddleware, UserController.getCurrentUser);
router.post("/fcm-token", authMiddleware, UserController.registerFcmToken);
router.get("/:id", authMiddleware, adminOnly, UserController.getUserById);

export default router;
