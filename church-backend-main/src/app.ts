import express from "express";
import path from "path";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import compression from "compression";
import mongoSanitize from "express-mongo-sanitize";
import hpp from "hpp";
import authRoutes from "./modules/auth/auth.routes.js";
import eventRoutes from "./modules/events/event.routes.js";
import stripJsonComments from "strip-json-comments";
import sermonRoutes from "./modules/sermon/sermon.routes.js";
import bookRoutes from "./modules/books/book.routes.js";
import paymentRoutes from "./modules/payments/payment.routes.js";
import purchaseRoutes from "./modules/purchases/purchase.route.js";
import subscriptionRoutes from "./modules/subscriptions/subscription.routes.js";
import testimonyRoutes from "./modules/testimonies/testimony.routes.js";
import donationRoutes from "./modules/donation/donation.routes.js";
import liveRoutes from "./modules/live/live.routes.js";
import homeRoutes from "./modules/home/home.routes.js";
import userRoutes from "./modules/users/user.routes.js";
import { ENV } from "./config/env.js";
import { ensureUploadDirectories } from "./utils/media.js";

ensureUploadDirectories();

const app = express();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: "Too many requests, please try again later.",
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: "Too many auth attempts, please try again later.",
});

app.use(
  cors({
    origin: ENV.CORS_ORIGINS,
    credentials: true,
  }),
);
app.use(helmet());
app.use(limiter);
app.use(express.json({ limit: "10kb" }));
app.use(compression());
app.use(mongoSanitize());
app.use(hpp());
app.disable("x-powered-by");

app.use(
  "/uploads",
  express.static(path.join(process.cwd(), "uploads", "public")),
);

app.use((req, res, next) => {
  if (req.is("application/json") && typeof req.body === "string") {
    try {
      const clean = stripJsonComments(req.body.replace(/^\uFEFF/, ""));
      req.body = JSON.parse(clean);
    } catch {
      return res.status(400).json({ error: "Invalid JSON" });
    }
  }
  next();
});

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/dashboard", homeRoutes);
app.use("/api/users", userRoutes);
app.use("/api/sermons", sermonRoutes);
app.use("/api/books", bookRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/purchase", purchaseRoutes);
app.use("/api/subscription", subscriptionRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/testimonies", testimonyRoutes);
app.use("/api/donations", donationRoutes);
app.use("/api/live", liveRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.url} not found`,
  });
});

app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error("GLOBAL ERROR:", err);
    res.status(500).json({
      success: false,
      message: err.message || "Internal Server Error",
    });
  },
);

export default app;
