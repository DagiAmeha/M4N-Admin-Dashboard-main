export type DonationStatus = "pending" | "completed" | "failed";

export interface IDonation extends Document {
  userId?: string;
  amount: number;
  reason?: string;
  currency: string;
  paymentRef: string;
  chapaTxId?: string;
  firstName: string;
  lastName: string;
  email: string;
  message?: string;
  status: DonationStatus;
  paidAt?: Date;
}

export interface InitializeDonationInput {
  amount: number;
  firstName: string;
  lastName: string;
  email: string;
  message?: string;
  userId?: string;
}
