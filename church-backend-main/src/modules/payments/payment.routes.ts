import { Router } from "express";
import {
  initializeBookPaymentController,
  getUserPaymentHistoryController,
} from "./payment.controller.js";
import {
  authMiddleware,
  requireVerifiedEmail,
} from "../auth/auth.middleware.js";
import {
  verifyBookPaymentController,
  verifyDonationController,
  verifySubscriptionController,
} from "./webhook.controller.js";

const router = Router();

router.get("/history", authMiddleware, getUserPaymentHistoryController);
router.post(
  "/initialize",
  authMiddleware,
  requireVerifiedEmail,
  initializeBookPaymentController,
);
router.get("/book/verify/:tx_ref", verifyBookPaymentController);
router.get("/subscription/verify/:tx_ref", verifySubscriptionController);
router.get("/donations/verify/:tx_ref", verifyDonationController);

export default router;
