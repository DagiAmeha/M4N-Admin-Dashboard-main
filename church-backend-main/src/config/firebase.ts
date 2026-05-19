import admin from "firebase-admin";
import type { ServiceAccount } from "firebase-admin";
import path from "path";
import { fileURLToPath } from "url";
import { existsSync, readFileSync } from "fs";
import stripJsonComments from "strip-json-comments";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function initializeFirebase(): void {
  if (admin.apps.length > 0) return;

  if (process.env.NODE_ENV === "test") {
    admin.initializeApp({ projectId: "church-test" });
    return;
  }

  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  let serviceAccount: ServiceAccount;

  if (serviceAccountJson) {
    try {
      serviceAccount = JSON.parse(serviceAccountJson) as ServiceAccount;
    } catch {
      throw new Error(
        "Invalid FIREBASE_SERVICE_ACCOUNT_JSON. Ensure it is valid JSON.",
      );
    }
  } else {
    const serviceAccountPath = path.join(
      __dirname,
      "../../serviceAccountKey.json",
    );

    if (!existsSync(serviceAccountPath)) {
      throw new Error(
        "Firebase credentials not configured. Set FIREBASE_SERVICE_ACCOUNT_JSON or add serviceAccountKey.json",
      );
    }

    const raw = readFileSync(serviceAccountPath, "utf8").replace(/^\uFEFF/, "");
    try {
      serviceAccount = JSON.parse(raw) as ServiceAccount;
    } catch {
      serviceAccount = JSON.parse(stripJsonComments(raw)) as ServiceAccount;
    }
  }

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

initializeFirebase();

export default admin;
