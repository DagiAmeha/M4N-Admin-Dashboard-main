import { Router } from "express";
import { EventController } from "./event.controller.js";
import { authMiddleware } from "../auth/auth.middleware.js";
import { adminOnly } from "../../middlewares/admin.middleware.js";
import { upload } from "../../middlewares/upload.js";

const router = Router();

// GET /api/events => List all events
router.get("/", authMiddleware, EventController.getAllEvents);
router.get("/my-events", authMiddleware, EventController.getMyEvents);
router.get(
  "/:id/registrations",
  authMiddleware,
  adminOnly,
  EventController.getEventRegistrations,
);

// GET /api/events/:id => Specific Event with ID
router.get("/:id", authMiddleware, EventController.getEventById);

/**
 * PROTECTED ROUTES
 */

// POST /api/events => Creates a new event (admin only)
router.post(
  "/",
  authMiddleware,
  adminOnly,
  upload.fields([
    { name: "cover_image", maxCount: 1 },
    { name: "coverImage", maxCount: 1 },
  ]),
  EventController.createEvent,
);

// PUT /api/events/:id => Updates an event (admin only)
router.put(
  "/:id",
  authMiddleware,
  adminOnly,
  upload.fields([
    { name: "cover_image", maxCount: 1 },
    { name: "coverImage", maxCount: 1 },
  ]),
  EventController.updateEvent,
);

// DELETE /api/events/:id => Deletes an event (admin only)
router.delete("/:id", authMiddleware, adminOnly, EventController.deleteEvent);

/**
 * USER REGISTRATION ROUTES
 */

// POST /api/events/:id/register => Registers a user for an event (user only)
router.post("/:id/register", authMiddleware, EventController.registerForEvent);

// DELETE /api/events/:id/unregister => Unregisters a user from an event (user only)
router.delete(
  "/:id/unregister",
  authMiddleware,
  EventController.unregisterFromEvent,
);

export default router;
