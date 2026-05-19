import mongoose, { Schema, Document } from "mongoose";

export interface ILive extends Document {
  youtubeVideoId: string;
  isLiveNow: boolean;
  durationMinutes: number | null;
}

const liveSchema = new Schema<ILive>(
  {
    youtubeVideoId: { type: String },
    isLiveNow: { type: Boolean, default: false },
    durationMinutes: { type: Number, default: null },
  },
  { timestamps: true },
);

export default mongoose.model<ILive>("Live", liveSchema);
