import { isAxiosError } from "axios";

const validationMessages = new Map([
  ["name and image are required", "Enter a name and choose an image."],
  ["cover image is required", "Choose a cover image."],
  ["both cover image and book file are required", "Choose a cover image and PDF."],
  ["title must be at least 3 characters long", "Use at least 3 characters for the title."],
  ["text_content must be at least 10 characters long", "Use at least 10 characters for the content."],
  ["posted_by is required", "Enter who posted the testimony."],
  ["description is required", "Enter a description."],
  ["location is required", "Enter a location."],
  ["valid date_time (iso string) is required", "Enter a valid date and time."],
  ["capacity must be a positive whole number or null", "Enter a whole number or leave capacity blank."],
  ["choose regular or special.", "Choose Regular or Special."],
  ["upload the audio file to make this teaching premium", "Upload audio to make this sermon premium."],
  ["upload exceeds the 100 mb limit", "Each file must be 100 MB or less."],
  ["cannot delete category while sermons reference it", "Move its sermons before deleting this category."],
  ["category with that name already exists", "This name already exists."],
  ["another category with that name exists", "This name already exists."],
  ["you cannot delete your own account.", "You cannot delete your own account."],
]);

export class UserFacingError extends Error {}

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof UserFacingError) return error.message;
  if (!isAxiosError<{ message?: unknown }>(error)) return fallback;

  const response = error.response;
  if (!response) {
    return error.code === "ECONNABORTED" || error.code === "ETIMEDOUT"
      ? "Request timed out. Try again."
      : "Couldn’t connect. Check your internet.";
  }

  if (response.status >= 500) return fallback;
  if (response.status === 401) return "Session expired. Sign in again.";
  if (response.status === 403) return "You don’t have permission.";
  if (response.status === 413) return "Upload too large. Choose a smaller file.";
  if (response.status === 429) return "Too many requests. Try again later.";

  const raw = response.data?.message;
  const message = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  const mapped = validationMessages.get(message);
  if (mapped) return mapped;
  if (message.includes("duplicate key")) return "This name already exists.";
  if (message.includes("category") && /\b(used|assigned|contains)\b/.test(message)) {
    return "Move its sermons before deleting this category.";
  }
  if (message.startsWith("unsupported file type")) return "Choose a supported file type.";
  if (message === "too many files" || message === "unexpected field") return "Check the number of files.";
  if (message.endsWith("not found") || response.status === 404) {
    return "This item is no longer available.";
  }
  if (response.status === 409) return "This item changed. Refresh and try again.";
  return fallback;
}

export function signInErrorMessage(error: unknown) {
  if (isAxiosError(error) && error.response?.status === 401) {
    return "Couldn’t verify this account.";
  }
  const code = typeof error === "object" && error !== null && "code" in error
    ? error.code
    : undefined;
  switch (code) {
    case "auth/invalid-email": return "Enter a valid email address.";
    case "auth/user-disabled": return "This account is disabled.";
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password": return "Incorrect email or password.";
    case "auth/too-many-requests": return "Too many attempts. Try again later.";
    case "auth/network-request-failed": return "Couldn’t connect. Check your internet.";
    default: return apiErrorMessage(error, "Couldn’t sign in. Try again.");
  }
}
