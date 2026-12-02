export function requiredText(value: string, label: string, minLength = 1) {
  const length = value.trim().length;
  if (!length) return `Enter ${label}.`;
  if (length < minLength) return `Use at least ${minLength} characters.`;
}

export function positivePrice(value: string) {
  const price = Number(value);
  return Number.isFinite(price) && price > 0 ? price : null;
}

export function wholeNumber(value: string, min = 1, max = Number.MAX_SAFE_INTEGER) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= min && number <= max
    ? number
    : null;
}

export function validDate(value: string) {
  if (!/^\d{4,}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().split("T")[0] === value;
}

const videoId = /^[a-zA-Z0-9_-]{11}$/;

export function youtubeId(value: string): string | null {
  const input = value.trim();
  if (videoId.test(input)) return input;
  try {
    const url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
    const host = url.hostname.replace(/^(www|m)\./, "");
    const [section, pathId] = url.pathname.split("/").filter(Boolean);
    const id = host === "youtu.be"
      ? section
      : host === "youtube.com"
        ? section === "watch"
          ? url.searchParams.get("v")
          : ["embed", "live", "shorts"].includes(section) ? pathId : null
        : null;
    return id && videoId.test(id) ? id : null;
  } catch {
    return null;
  }
}

const uploadRules = {
  image: {
    types: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"],
    hint: "JPG, PNG, WebP, GIF or AVIF",
  },
  pdf: {
    types: ["application/pdf"],
    hint: "PDF",
  },
  audio: {
    types: [
      "audio/mpeg", "audio/mp3", "audio/mp4", "audio/x-m4a",
      "audio/aac", "audio/wav", "audio/x-wav", "audio/ogg", "audio/webm",
    ],
    hint: "MP3, M4A, AAC, WAV, OGG or WebM",
  },
};

export type UploadKind = keyof typeof uploadRules;
export const maxTestimonyImages = 10;
const maxFileSize = 100 * 1024 * 1024;

export function uploadAccept(kind: UploadKind) {
  return uploadRules[kind].types.join(",");
}

export function uploadHint(kind: UploadKind) {
  return `${uploadRules[kind].hint}. Up to 100 MB per file.`;
}

export function validateFiles(files: readonly File[], kind: UploadKind, limit = 1) {
  if (files.length && limit === 0) return "Remove a saved image first.";
  if (files.length > limit) return `Keep up to ${limit} ${limit === 1 ? "file" : "files"}.`;
  for (const file of files) {
    if (!uploadRules[kind].types.includes(file.type.toLowerCase())) {
      return kind === "pdf" ? "Choose a PDF." : `Choose ${uploadRules[kind].hint}.`;
    }
    if (!file.size) return "Choose a non-empty file.";
    if (file.size > maxFileSize) return "Each file must be 100 MB or less.";
  }
}

export function validateFile(file: File | null, kind: UploadKind, required = false) {
  if (file) return validateFiles([file], kind);
  if (required) return kind === "pdf" ? "Choose a PDF." : "Choose an image.";
}
