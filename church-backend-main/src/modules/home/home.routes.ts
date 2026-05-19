import { Router } from "express";
import { HomeController } from "./home.controller.js";
import { authMiddleware } from "../auth/auth.middleware.js";
import { adminOnly } from "../../middlewares/admin.middleware.js";

const router = Router();

router.get("/", HomeController.getDashboard);
router.get(
  "/graph",
  authMiddleware,
  adminOnly,
  HomeController.getDashboardGraph,
);

export default router;
