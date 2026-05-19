import Live from "./live.model.js";
import { NotificationService } from "../notifications/notification.service.js";

export class LiveService {
  // public — current live or scheduled
  static async getCurrentLive() {
    const live = await Live.find({ isLiveNow: true })
      .sort({ createdAt: -1 })
      .select(" youtubeVideoId isLiveNow");
    return live.length > 0 ? live[0] : null;
  }

  // admin — start immediately
  static async startNow(youtubeVideoId: string, durationMinutes?: number) {
    const currentLive = await Live.find({});

    if (currentLive.length >= 1) {
      const live = currentLive[0];
      live.youtubeVideoId = youtubeVideoId;
      live.isLiveNow = true;
      await live.save();
      return live;
    } else {
      return Live.create({
        youtubeVideoId,
        isLiveNow: true,
        durationMinutes: durationMinutes || null,
      });
    }
  }

  // admin — stop manually
  static async stopLive() {
    const live = await Live.findOneAndUpdate(
      { isLiveNow: true }, // Find the one that is live
      {
        isLiveNow: false,
        youtubeVideoId: "",
        durationMinutes: null,
      },
      { new: true }, // Returns the updated document
    );

    if (!live) return null;

    return live;
  }
}
