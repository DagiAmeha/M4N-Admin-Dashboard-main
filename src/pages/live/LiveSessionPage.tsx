import { useState, type FormEvent } from "react";
import { Play, Radio, Square, Youtube } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { apiErrorMessage } from "../../api/errors";
import useApiQuery from "../../api/useApiQuery";
import Button from "../../components/ui/Button";
import ErrorNotice from "../../components/ui/ErrorNotice";
import { Input } from "../../components/ui/Input";
import PageHeader from "../../components/ui/PageHeader";
import { wholeNumber, youtubeId } from "../../lib/validation";
import { useFieldErrors } from "../../lib/useFieldErrors";

interface LiveResponse {
  data?: { isLiveNow?: boolean; isLive?: boolean; youtubeVideoId?: string };
  isLiveNow?: boolean;
  isLive?: boolean;
  youtubeVideoId?: string;
}

const statusMeta = {
  unknown: { label: "Unknown", className: "border-gray-200 bg-gray-100 text-gray-700" },
  live: { label: "Live", className: "border-green-200 bg-green-100 text-green-700" },
  stopped: { label: "Stopped", className: "border-gray-200 bg-gray-100 text-gray-700" },
};

export default function LiveSessionPage() {
  const [videoInput, setVideoInput] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [action, setAction] = useState<"start" | "stop" | null>(null);
  const { errors, check, clear } = useFieldErrors<"video" | "duration">();
  const query = useApiQuery<LiveResponse>("/api/live", "Couldn’t load live status.");
  const response = query.data?.data ?? query.data;
  const isLive = response?.isLiveNow ?? response?.isLive;
  const status = isLive === true ? "live" : isLive === false ? "stopped" : "unknown";
  const statusError = query.error ?? (!query.loading && status === "unknown" ? "Couldn’t read live status." : undefined);

  async function handleStartLive(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (action) return;
    const video = youtubeId(videoInput);
    const minutes = wholeNumber(durationMinutes, 1, 1440);
    if (!check(event.currentTarget, {
      video: video ? undefined : "Enter a YouTube link or video ID.",
      duration: minutes === null ? "Enter 1–1440 whole minutes." : undefined,
    }) || !video || minutes === null) return;

    setAction("start");
    try {
      await api.post("/api/live/start", { youtubeVideoId: video, durationMinutes: minutes });
      setVideoInput("");
      setDurationMinutes("");
      toast.success("Live session started");
      query.reload();
    } catch (error) {
      toast.error(apiErrorMessage(error, "Couldn’t start the live session."));
    } finally {
      setAction(null);
    }
  }

  async function handleStopLive() {
    if (action) return;
    setAction("stop");
    try {
      await api.post("/api/live/stop");
      toast.success("Live session stopped");
      query.reload();
    } catch (error) {
      toast.error(apiErrorMessage(error, "Couldn’t stop the live session."));
    } finally {
      setAction(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Live Session"
        subtitle="Manage your church’s live broadcast"
        icon={Radio}
        color="bg-rose-600"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleStartLive} noValidate className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="text-base font-bold text-gray-900">Start live session</h2>
          <fieldset disabled={Boolean(action)} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input
              label="YouTube link or video ID *"
              required
              value={videoInput}
              error={errors.video}
              onChange={(event) => {
                setVideoInput(event.target.value);
                clear("video");
              }}
              placeholder="https://youtu.be/…"
            />
            <Input
              label="Duration (minutes) *"
              required
              type="number"
              min="1"
              max="1440"
              step="1"
              value={durationMinutes}
              error={errors.duration}
              onChange={(event) => {
                setDurationMinutes(event.target.value);
                clear("duration");
              }}
              placeholder="e.g. 120"
            />
          </fieldset>
          <div className="mt-5 flex items-center gap-3">
            <Button type="submit" disabled={Boolean(action)}>
              <Play size={16} />
              {action === "start" ? "Starting…" : "Start live"}
            </Button>
          </div>
        </form>

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">Session status</h3>
          <div
            role="status"
            className={`mt-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold ${statusMeta[status].className}`}
          >
            <span className="h-2 w-2 rounded-full bg-current opacity-75" />
            {query.loading ? "Checking…" : statusMeta[status].label}
          </div>
          {statusError ? (
            <div className="mt-4">
              <ErrorNotice message={statusError} onRetry={query.reload} />
            </div>
          ) : (
            <div className="mt-5 flex items-start gap-2 rounded-lg border border-gray-100 bg-gray-50 p-4 text-sm text-gray-700">
              <Youtube size={16} className="mt-0.5 text-red-500" />
              <div>
                <p className="font-medium text-gray-900">Video ID</p>
                <p className="break-all">{isLive ? response?.youtubeVideoId || "—" : "—"}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-gray-900">Stop live session</h2>
        <div className="mt-4">
          <Button
            variant="danger"
            onClick={handleStopLive}
            disabled={Boolean(action) || query.loading || status === "stopped"}
          >
            <Square size={16} />
            {action === "stop" ? "Stopping…" : "Stop live"}
          </Button>
        </div>
      </div>
    </div>
  );
}
