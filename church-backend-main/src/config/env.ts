const isProduction = process.env.NODE_ENV === "production";

const frontendUrl =
  process.env.FRONTEND_URL?.trim() || "http://localhost:5173";

const corsOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean)
  : [frontendUrl];

export const ENV = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT) || 5000,
  MONGODB_URI:
    process.env.MONGODB_URI?.replace(
      "<db_password>",
      process.env.PASSWORD || "",
    ) || "",
  JWT_SECRET:
    process.env.JWT_SECRET ||
    (isProduction ? "" : "dev-only-change-in-production"),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  CHAPA_TEST_SECRET_KEY: process.env.CHAPA_TEST_SECRET_KEY || "",
  CHAPA_SECRET: process.env.CHAPA_SECRET || "",
  FRONTEND_URL: frontendUrl,
  CORS_ORIGINS: corsOrigins,
  PAYMENT_SUCCESS_URL:
    process.env.PAYMENT_SUCCESS_URL?.trim() ||
    `${frontendUrl}/payment-success`,
  PAYMENT_FAILED_URL:
    process.env.PAYMENT_FAILED_URL?.trim() || `${frontendUrl}/payment-failed`,
  SUBSCRIPTION_SUCCESS_URL:
    process.env.SUBSCRIPTION_SUCCESS_URL?.trim() ||
    `${frontendUrl}/subscription-success`,
  SUBSCRIPTION_FAILED_URL:
    process.env.SUBSCRIPTION_FAILED_URL?.trim() ||
    `${frontendUrl}/subscription-failed`,
};

if (isProduction) {
  if (!ENV.JWT_SECRET) {
    throw new Error("JWT_SECRET is required when NODE_ENV=production");
  }
  if (!ENV.MONGODB_URI) {
    throw new Error("MONGODB_URI is required when NODE_ENV=production");
  }
}
