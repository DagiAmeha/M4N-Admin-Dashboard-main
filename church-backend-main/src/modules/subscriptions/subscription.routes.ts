import { Router } from "express";
import {
  getPlansController,
  mySubscriptionController,
  cancelSubscriptionController,
  getAllSubscriptionsController,
} from "./subscription.controller.js";
// ...existing code...

// ...existing code...
import { initializeSubscriptionPaymentController } from "../payments/payment.controller.js";
import {
  authMiddleware,
  requireVerifiedEmail,
} from "../auth/auth.middleware.js";
import { adminOnly } from "../../middlewares/admin.middleware.js";
import { createPlanController } from "./subscription.controller.js";

const router = Router();

/**
 * Subscription routes:
 * GET /all?page=1&limit=20 - list all subscriptions with pagination (admin only)
 * GET /plans - list all active subscription plans
 * POST /:planId/initiate - initiate subscription payment for a plan
 * GET /my-subscription - get current user's active subscription
 * POST /:subscriptionId/cancel - cancel current user's subscription
 * POST /admin/plans - create a new subscription plan (admin only)
 */

router.get("/all", authMiddleware, adminOnly, getAllSubscriptionsController);
router.get("/plans", authMiddleware, getPlansController);
router.post(
  "/:planId/initiate",
  authMiddleware,
  requireVerifiedEmail,
  initializeSubscriptionPaymentController,
);
router.get("/my-subscription", authMiddleware, mySubscriptionController);
router.delete(
  "/:subscriptionId/cancel",
  authMiddleware,
  cancelSubscriptionController,
);
router.post("/plans/create", authMiddleware, adminOnly, createPlanController);

export default router;
