import { Request, Response } from "express";
import { LiveService } from "./live.service.js";

export class LiveController {
  static async getCurrent(req: Request, res: Response) {
    const data = await LiveService.getCurrentLive();

    if (!data) {
      res
        .status(404)
        .json({ success: false, message: "No live stream currently active" });
      return;
    }
    res.status(200).json({ success: true, data });
  }

  static async startNow(req: Request, res: Response) {
    const { youtubeVideoId, durationMinutes: rawDuration } = req.body;
    const parsedDuration =
      rawDuration != null && rawDuration !== ""
        ? Number(rawDuration)
        : undefined;
    const durationMinutes =
      parsedDuration !== undefined &&
      Number.isFinite(parsedDuration) &&
      parsedDuration > 0
        ? Math.round(parsedDuration)
        : undefined;

    const data = await LiveService.startNow(youtubeVideoId, durationMinutes);
    res.status(200).json({ success: true, data });
  }

  static async stop(req: Request, res: Response) {
    const data = await LiveService.stopLive();

    if (!data) {
      res
        .status(404)
        .json({ success: false, message: "No live stream currently active" });
      return;
    }

    res.status(200).json({
      success: true,
      data,
    });
  }
}
