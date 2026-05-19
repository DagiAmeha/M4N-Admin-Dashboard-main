import { Router } from "express";
import { LiveController } from "./live.controller.js";
import { authMiddleware } from "../auth/auth.middleware.js";
import { adminOnly } from "../../middlewares/admin.middleware.js";

const router = Router();

// public
router.get("/", authMiddleware, LiveController.getCurrent);

// admin
router.post("/start", authMiddleware, adminOnly, LiveController.startNow);
router.post("/stop", authMiddleware, adminOnly, LiveController.stop);

export default router;
