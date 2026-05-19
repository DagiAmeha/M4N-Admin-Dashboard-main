import { Request, Response } from "express";
import { ENV } from "../../config/env.js";
import {
  verifyBookPayment,
  verifyDonationPayment,
  verifySubscriptionPayment,
} from "./payment.service.js";

export const verifyBookPaymentController = async (
  req: Request,
  res: Response,
) => {
  try {
    const tx_ref = req.params.tx_ref;
    const success = await verifyBookPayment(tx_ref);

    if (success) {
      return res.redirect(ENV.PAYMENT_SUCCESS_URL);
    }

    return res.redirect(ENV.PAYMENT_FAILED_URL);
  } catch (error) {
    console.error("verifyBookPaymentController error:", error);
    return res.redirect(ENV.PAYMENT_FAILED_URL);
  }
};

export const verifySubscriptionController = async (
  req: Request,
  res: Response,
) => {
  try {
    const tx_ref = req.params.tx_ref;
    const success = await verifySubscriptionPayment(tx_ref);

    if (success) {
      return res.redirect(ENV.SUBSCRIPTION_SUCCESS_URL);
    }

    return res.redirect(ENV.SUBSCRIPTION_FAILED_URL);
  } catch (error) {
    console.error("verifySubscriptionController error:", error);
    return res.redirect(ENV.SUBSCRIPTION_FAILED_URL);
  }
};

export const verifyDonationController = async (req: Request, res: Response) => {
  try {
    const { tx_ref } = req.params;
    await verifyDonationPayment(tx_ref);
    res.sendStatus(200);
  } catch (err) {
    console.error("verifyDonationController error:", err);
    res.sendStatus(500);
  }
};
