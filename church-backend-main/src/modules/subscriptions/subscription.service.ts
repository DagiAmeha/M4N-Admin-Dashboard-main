import Subscription from "./subscription.model.js";
import { SubscriptionPlan } from "./plan.model.js";
import { SubscriptionStatus } from "./subscription.types.js";
import slugify from "slugify";
import { ISubscriptionPlan } from "./plan.types.js";
import { User } from "../users/user.model.js";
import { UserService } from "../users/user.service.js";
import { NotificationService } from "../notifications/notification.service.js";

const slugifyFn = (slugify as any).default ? (slugify as any).default : slugify;
const DAY_MS = 24 * 60 * 60 * 1000;

/* ======================================================
   CREATE NEW PLAN (ADMIN)
====================================================== */
export const createPlan = async (planData: Partial<ISubscriptionPlan>) => {
  const base = slugifyFn(planData.name || "plan", {
    lower: true,
    strict: true,
  });
  let slug = base;
  let counter = 0;
  while (await SubscriptionPlan.exists({ slug })) {
    counter += 1;
    slug = `${base}-${counter}`;
  }
  const plan = await SubscriptionPlan.create({ ...planData, slug });
  return plan;
};

export interface PaginatedSubscriptions {
  subs: Array<Awaited<ReturnType<typeof Subscription.find>>[0]>;

  total: number;
}

export const getAllSubscriptions = async (
  page = 1,
  limit = 20,
): Promise<PaginatedSubscriptions> => {
  // calculate skip for pagination
  const skip = (page - 1) * limit;

  // perform both query and count in parallel
  const [subs, total] = await Promise.all([
    Subscription.find({})
      .populate("plan")
      .populate("user")
      .skip(skip)
      .limit(limit),
    Subscription.countDocuments(),
  ]);

  return {
    subs,
    total,
  };
};

/* ======================================================
   GET ALL ACTIVE PLANS
====================================================== */
export const getActivePlans = async () => {
  return SubscriptionPlan.find({ status: "active" }).sort({ price: 1 });
};

/* ======================================================
   GET USER ACTIVE SUBSCRIPTION
====================================================== */
export const getUserActiveSubscription = async (userId: string | undefined) => {
  if (!userId) {
    throw new Error("User ID is required");
  }
  return Subscription.findOne({
    userId,
    status: SubscriptionStatus.ACTIVE,
    endDate: { $gt: new Date() },
  })
    .populate("plan")
    .populate("user");
};

/* ======================================================
   CHECK IF USER HAS ACTIVE SUBSCRIPTION
====================================================== */
export const hasActiveSubscription = async (
  userId: string,
): Promise<boolean> => {
  const sub = await Subscription.findOne({
    userId,
    status: SubscriptionStatus.ACTIVE,
    endDate: { $gt: new Date() },
  });

  return !!sub;
};

/* ======================================================
   CANCEL SUBSCRIPTION (DOES NOT REMOVE ACCESS UNTIL END)
====================================================== */
export const cancelSubscription = async (userId: string | undefined) => {
  const sub = await Subscription.findOne({
    userId,
    status: SubscriptionStatus.ACTIVE,
  });

  if (!sub) throw new Error("No active subscription");

  sub.status = SubscriptionStatus.CANCELLED;
  await sub.save();

  const user = await UserService.findByFirebaseUid(userId);

  if (user) {
    user.is_premium = false;
    user.premium_until = undefined;
    await user.save();
  }
  // re-query to apply population cleanly (avoids typing issues)
  const populated = await Subscription.findById(sub._id)
    .populate("plan")
    .populate("user");
  return populated;
};

/* ======================================================
   EXPIRE OLD SUBSCRIPTIONS (FOR CRON JOB)
====================================================== */
// services/subscription.service.js

export const expireSubscriptionsService = async () => {
  try {
    const now = new Date();
    const soonThreshold = new Date(now.getTime() + DAY_MS);

    const expiringSoonSubscriptions = await Subscription.find({
      status: "active",
      endDate: { $gt: now, $lte: soonThreshold },
    }).select("userId");

    const expiringSoonUserIds = [
      ...new Set(
        expiringSoonSubscriptions
          .map((subscription) => subscription.userId)
          .filter((userId): userId is string => !!userId),
      ),
    ];

    await Promise.allSettled(
      expiringSoonUserIds.map((userId) =>
        NotificationService.notifyUserByFirebaseUid(
          userId,
          "Subscription Expiring",
          "Your subscription expires soon.",
        ),
      ),
    );

    // 1. Find active subscriptions that are already expired
    const expiredSubscriptions = await Subscription.find({
      status: "active",
      endDate: { $lt: now },
    });

    if (!expiredSubscriptions.length) {
      console.log("No subscriptions to expire");
      return;
    }

    const subscriptionIds = expiredSubscriptions.map((s) => s._id);
    const userIds = expiredSubscriptions.map((s) => s.userId);

    // 2. Mark subscriptions as expired
    await Subscription.updateMany(
      { _id: { $in: subscriptionIds } },
      { $set: { status: "expired" } },
    );

    // 3. Remove user access (example logic — adjust to your system)
    await User.updateMany(
      { _id: { $in: userIds } },
      { $set: { is_premium: false } },
    );

    console.log(`${subscriptionIds.length} subscriptions expired successfully`);
  } catch (error) {
    console.error("Error expiring subscriptions:", error);
    throw error;
  }
};
