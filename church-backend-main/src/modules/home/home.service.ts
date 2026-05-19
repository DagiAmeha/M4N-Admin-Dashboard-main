import Live from "../live/live.model.js";
import { SermonModel } from "../sermon/sermon.model.js";
import { Event } from "../events/event.model.js";
import { Testimony } from "../testimonies/testimony.model.js";
import { LiveService } from "../live/live.service.js";
import { User } from "../users/user.model.js";
import Purchase from "../purchases/purchase.model.js";
import Subscription from "../subscriptions/subscription.model.js";
import { SubscriptionStatus } from "../subscriptions/subscription.types.js";
import { Donation } from "../donation/donation.model.js";

interface MonthlyAggregateRow {
  _id: number;
  count: number;
  amount: number;
}

export class HomeService {
  static async getDashboardGraphData(year: number) {
    const startOfYear = new Date(Date.UTC(year, 0, 1));
    const startOfNextYear = new Date(Date.UTC(year + 1, 0, 1));

    const [subscriptionRows, purchaseRows, donationRows] = await Promise.all([
      Subscription.aggregate<MonthlyAggregateRow>([
        {
          $match: {
            status: {
              $in: [SubscriptionStatus.ACTIVE],
            },
            startDate: {
              $gte: startOfYear,
              $lt: startOfNextYear,
            },
          },
        },
        {
          $group: {
            _id: { $month: "$startDate" },
            count: { $sum: 1 },
            amount: { $sum: { $ifNull: ["$amount", 0] } },
          },
        },
      ]),

      Purchase.aggregate<MonthlyAggregateRow>([
        {
          $match: {
            status: "completed",
            paidAt: {
              $gte: startOfYear,
              $lt: startOfNextYear,
            },
          },
        },
        {
          $group: {
            _id: { $month: "$paidAt" },
            count: { $sum: 1 },
            amount: { $sum: { $ifNull: ["$amount", 0] } },
          },
        },
      ]),

      Donation.aggregate<MonthlyAggregateRow>([
        {
          $match: {
            status: "completed",
            paidAt: {
              $gte: startOfYear,
              $lt: startOfNextYear,
            },
          },
        },
        {
          $group: {
            _id: { $month: "$paidAt" },
            count: { $sum: 1 },
            amount: { $sum: { $ifNull: ["$amount", 0] } },
          },
        },
      ]),
    ]);

    const toSeries = (rows: MonthlyAggregateRow[]) => {
      const counts = Array<number>(12).fill(0);
      const amounts = Array<number>(12).fill(0);

      for (const row of rows) {
        const monthIndex = row._id - 1;

        if (monthIndex < 0 || monthIndex > 11) {
          continue;
        }

        counts[monthIndex] = row.count ?? 0;
        amounts[monthIndex] = row.amount ?? 0;
      }

      return {
        counts,
        amounts,
        total_count: counts.reduce((sum, value) => sum + value, 0),
        total_amount: amounts.reduce((sum, value) => sum + value, 0),
      };
    };

    return {
      year,
      months: [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
      ],
      series: {
        subscriptions: toSeries(subscriptionRows),
        book_purchases: toSeries(purchaseRows),
        donations: toSeries(donationRows),
      },
    };
  }

  static async getDashboardData() {
    const now = new Date();

    /*
    LATEST SERMONS
    */
    const latestSermons = await SermonModel.find()
      .sort({ createdAt: -1 })
      .limit(3)
      .select("title pastor_name date description cover_image")
      .lean();

    const formattedSermons = latestSermons.map((sermon) => ({
      title: sermon.title,
      pastor_name: sermon.pastor_name,
      date: sermon.date,
      description: sermon.description,
      cover_image: sermon.cover_image,
    }));

    /*
    UPCOMING EVENTS
    */
    const upcomingEvents = await Event.find({
      eventDate: { $gte: now },
    })
      .sort({ eventDate: 1 })
      .limit(5)
      .select("title eventDate time")
      .lean();

    const eventsData = upcomingEvents.map((event) => {
      const d = new Date(event.date_time);

      return {
        day: d.getDate(),
        month: d.toLocaleString("default", { month: "short" }),
        title: event.title,
        time: d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
    });

    /*
    RECENT TESTIMONIES
    */
    const testimonies = await Testimony.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select("posted_by text_content profile_image")
      .lean();

    const testimoniesOwners = testimonies.map((t) => t.posted_by);

    const users = await User.find({ firebaseUid: { $in: testimoniesOwners } })
      .select("firebaseUid username profile_image")
      .lean();
    const testimoniesData = testimonies.map((t) => ({
      user_name:
        users.find((u) => u.firebaseUid === t.posted_by)?.username ||
        "Anonymous",
      text_content: t.text_content,
      profile_image:
        users.find((u) => u.firebaseUid === t.posted_by)?.profile_image || null,
    }));

    /*
    FINAL RESPONSE
    */
    return {
      latest_sermon: formattedSermons,
      upcoming_events: eventsData,
      testimonies: testimoniesData,
    };
  }
}
