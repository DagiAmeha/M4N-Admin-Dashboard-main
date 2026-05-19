import "dotenv/config";
import { Server } from "http";

// --------------------------------------------------------------------------
// Uncaught Exceptions (handle immediately at the top)
// --------------------------------------------------------------------------
process.on("uncaughtException", (error: Error) => {
  console.error("UNCAUGHT EXCEPTION! 💥 Shutting down...");
  console.error(error);
  process.exit(1);
});

import app from "./app.js";
import { connectDB } from "./config/db.js";
import { ENV } from "./config/env.js";
import { startSubscriptionExpiryJob } from "./jobs/subscription-expiry.job.js";
import { startEventExpiryJob } from "./jobs/event-expiry.job.js";

let server: Server;

const startServer = async (): Promise<void> => {
  try {
    // Connect to MongoDB
    await connectDB();

    // Start server
    server = app.listen(ENV.PORT, () => {
      console.log(`Server is running on port ${ENV.PORT}`);
      console.log(`Health check: http://localhost:${ENV.PORT}/health`);
      console.log(`Auth API: http://localhost:${ENV.PORT}/api/auth`);

      // Start background jobs
      startSubscriptionExpiryJob();
      startEventExpiryJob();
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();

// --------------------------------------------------------------------------
// Unhandled Promise Rejections
// --------------------------------------------------------------------------
process.on("unhandledRejection", (reason: unknown) => {
  console.error("UNHANDLED REJECTION! 💥 Shutting down...");
  console.error(reason);

  if (server) {
    server.close(() => {
      process.exit(1);
    });
  } else {
    process.exit(1);
  }
});
