import Purchase from "../purchases/purchase.model.js";
import Subscription from "../subscriptions/subscription.model.js";
import { Donation } from "../donation/donation.model.js";

export const getUserPaymentHistory = async (userId: string) => {
  // Book Purchases
  const purchases = await Purchase.find({ userId, status: "completed" })
    .populate("book", "title author coverImage")
    .limit(10)
    .sort({ paidAt: -1 });

  // Subscription Payments
  const subscriptions = await Subscription.find({ userId, status: "active" })
    .populate("plan", "name price durationDays")
    .sort({ startDate: -1 });

  // Donations
  const donations = await Donation.find({ userId, status: "completed" })
    .limit(10)
    .sort({
      paidAt: -1,
    });

  return {
    purchases,
    subscriptions,
    donations,
  };
};
