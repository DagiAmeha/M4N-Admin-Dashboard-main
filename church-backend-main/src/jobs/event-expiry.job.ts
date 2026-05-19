import cron from "node-cron";
import { EventService } from "../modules/events/event.service.js";

const EVENT_EXPIRY_CRON = "0 0 * * *"; // every day at 00:00 UTC

const cleanupExpiredEvents = async () => {
  try {
    console.log("Running expired events cleanup...");

    const deletedCount = await EventService.deleteExpiredEvents();

    if (deletedCount > 0) {
      console.log(
        `Expired events cleanup complete. Deleted ${deletedCount} event(s).`,
      );
      return;
    }

    console.log("Expired events cleanup complete. No expired events found.");
  } catch (error) {
    console.error("Expired events cleanup failed:", error);
  }
};

export const startEventExpiryJob = () => {
  console.log("Event expiry cron job started...");

  cron.schedule(EVENT_EXPIRY_CRON, cleanupExpiredEvents, {
    timezone: "UTC",
  });

  // Run once on startup so stale events are cleaned immediately.
  void cleanupExpiredEvents();
};
