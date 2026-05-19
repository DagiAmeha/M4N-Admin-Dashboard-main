import { getUserPaymentHistory } from "./paymentHistory.service.js";
import { Request, Response } from "express";
import {
  initializeBookPayment,
  initializeSubscriptionPayment,
} from "./payment.service.js";
import { initializeDonationPayment } from "../payments/payment.service.js";
import Subscription from "../subscriptions/subscription.model.js";
import { ISubscriptionInput } from "../subscriptions/subscription.types.js";
import { IPurchaseInput } from "../purchases/purchase.types.js";
import { InitializeDonationInput } from "../donation/donation.types.js";
import Purchase from "../purchases/purchase.model.js";

/* ======================================================
   GET USER PAYMENT HISTORY
====================================================== */
export const getUserPaymentHistoryController = async (
  req: Request,
  res: Response,
) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res
        .status(400)
        .json({ success: false, message: "User ID is required" });
    }
    const history = await getUserPaymentHistory(userId);
    res.json({ success: true, data: history });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch payment history" });
  }
};
export const initializeBookPaymentController = async (
  req: Request & { body: IPurchaseInput },
  res: Response,
) => {
  const { email, firstName, lastName } = req.body;

  if (!email || !firstName || !lastName) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  try {
    const userId = req.userId;
    const { bookId } = req.params;

    const exixtingPurchase = await Purchase.findOne({
      userId,
      book: bookId,
      status: "completed",
    });

    if (exixtingPurchase) {
      return res
        .status(400)
        .json({ message: "You have already purchased this book." });
    }

    const checkoutUrl = await initializeBookPayment({
      email,
      firstName,
      lastName,
      userId,
      bookId,
    });

    return res.status(200).json({ checkoutUrl });
  } catch (error) {
    console.error("initializeBookPaymentController error:", error);
    return res.status(500).json({ message: "Failed to initialize payment" });
  }
};
export const initializeSubscriptionPaymentController = async (
  req: Request & { body: ISubscriptionInput },
  res: Response,
) => {
  const { email, firstName, lastName } = req.body;

  if (!email || !firstName || !lastName) {
    return res.status(400).json({
      message: "Missing required fields: email or firstName or lastName",
    });
  }

  const userId = req.userId; // from auth middleware
  const { planId } = req.params;

  const existingSubscription = await Subscription.findOne({
    userId,
    plan: planId,
    status: "active",
  });

  if (existingSubscription) {
    return res.status(400).json({
      message: "You already have an active subscription for this plan.",
    });
  }

  try {
    const checkoutUrl = await initializeSubscriptionPayment({
      email,
      firstName,
      lastName,
      userId,
      planId,
    });

    return res.status(200).json({ checkoutUrl });
  } catch (error) {
    console.error("initializeSubscriptionPaymentController error:", error);
    return res.status(500).json({ message: "Failed to initialize payment" });
  }
};

/* ======================================================
   INITIALIZE DONATION
====================================================== */
export const initializeDonationPaymentController = async (
  req: Request & { body: InitializeDonationInput },
  res: Response,
) => {
  const { email, firstName, lastName, amount } = req.body;

  if (!email || !firstName || !lastName || !amount) {
    return res.status(400).json({
      message:
        "Missing required fields: email or firstName or lastName or amount",
    });
  }

  try {
    const checkoutUrl = await initializeDonationPayment({
      ...req.body,
    });

    res.json({ checkoutUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Donation initialization failed" });
  }
};

export default initializeBookPaymentController;
