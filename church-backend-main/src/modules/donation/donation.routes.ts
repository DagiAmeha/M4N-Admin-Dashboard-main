import { Router } from "express";
import { getAllDonationsController } from "./donation.controller.js";
import { initializeDonationPaymentController } from "../payments/payment.controller.js";
import {
  authMiddleware,
  requireVerifiedEmail,
} from "../auth/auth.middleware.js";
import { adminOnly } from "../../middlewares/admin.middleware.js";

const router = Router();

router.get("/all", authMiddleware, adminOnly, getAllDonationsController);
router.post(
  "/initialize",
  authMiddleware,
  requireVerifiedEmail,
  initializeDonationPaymentController,
);

export default router;
