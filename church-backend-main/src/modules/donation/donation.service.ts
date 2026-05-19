import { InitializeDonationInput } from "./donation.types.js";
import { Donation } from "./donation.model.js";
import { initializeDonationPayment } from "../payments/payment.service.js";
import { User } from "../users/user.model.js";

export const getAllDonations = async (page: number, limit: number) => {
  const skip = (page - 1) * limit;

  const [donations, total] = await Promise.all([
    Donation.find()
      .populate("user", "username email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Donation.countDocuments(),
  ]);
  return { donations, total };
};
