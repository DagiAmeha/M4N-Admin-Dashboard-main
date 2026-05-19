import { Event } from "./event.model.js";
import { EventRegistration } from "./event.registration.model.js";
import {
  IEventDocument,
  CreateEventInput,
  UpdateEventInput,
  IEventRegistrationDocument,
  IEventRegistrationsResponse,
  IRegisteredUserSummary,
} from "./event.types.js";
import { NotificationService } from "../notifications/notification.service.js";
import { User } from "../users/user.model.js";

interface IPopulatedEventRegistration extends Omit<
  IEventRegistrationDocument,
  "event_id"
> {
  event_id: IEventDocument;
}
export class EventService {
  /**
   * Create a new event
   */
  static async createEvent(input: CreateEventInput): Promise<IEventDocument> {
    const event = new Event(input);
    const savedEvent = await event.save();

    await NotificationService.notifyAllUsers(
      "New Church Event",
      "Check the latest church event.",
    );

    return savedEvent;
  }

  /**
   * Get all events (with pagination and filtering)
   */
  static async getAllEvents(
    options: {
      page?: number;
      limit?: number;
      upcoming?: boolean;
    } = {},
  ): Promise<{ events: IEventDocument[]; total: number }> {
    const { page = 1, limit = 10, upcoming = false } = options;
    const skip = (page - 1) * limit;

    const query: any = {};
    if (upcoming) {
      query.date_time = { $gte: new Date() };
    }

    const [events, total] = await Promise.all([
      Event.find(query).sort({ date_time: 1 }).skip(skip).limit(limit),
      Event.countDocuments(query),
    ]);

    return { events, total };
  }

  static async findRegisteredEventsById(
    eventId: string,
  ): Promise<IPopulatedEventRegistration[] | null> {
    return await EventRegistration.find({ event_id: eventId });
  }

  static async getEventsByUserId(
    userId: string,
  ): Promise<IPopulatedEventRegistration[] | null> {
    const registrations = await EventRegistration.find({ user_id: userId })
      .populate<{
        event_id: IEventDocument;
      }>("event_id")
      .exec();
    return registrations;
  }

  static async getEventRegistrationsByEventId(
    eventId: string,
  ): Promise<IEventRegistrationsResponse | null> {
    const event = await Event.findById(eventId);

    if (!event) {
      return null;
    }

    const registrations = await EventRegistration.find({ event_id: eventId })
      .sort({ createdAt: -1 })
      .select("user_id createdAt")
      .lean();

    const userIds = [...new Set(registrations.map((row) => row.user_id))];

    let usersByFirebaseUid = new Map<string, IRegisteredUserSummary>();

    if (userIds.length > 0) {
      const users = await User.find({ firebaseUid: { $in: userIds } })
        .select("firebaseUid username email phone_number profile_image role")
        .lean();

      usersByFirebaseUid = new Map(
        users.map((user) => [
          user.firebaseUid,
          {
            firebaseUid: user.firebaseUid,
            username: user.username,
            email: user.email,
            phone_number: user.phone_number,
            profile_image: user.profile_image ?? null,
            role: user.role,
          },
        ]),
      );
    }

    return {
      event,
      total_registered: registrations.length,
      registrations: registrations.map((registration) => ({
        registration_id: String(registration._id),
        user_id: registration.user_id,
        registered_at: registration.createdAt,
        user: usersByFirebaseUid.get(registration.user_id) ?? null,
      })),
    };
  }

  /**
   * Get a single event by ID
   */
  static async getEventById(id: string): Promise<IEventDocument | null> {
    return Event.findById(id);
  }

  /**
   * Update an event
   */
  static async updateEvent(
    id: string,
    input: UpdateEventInput,
  ): Promise<IEventDocument | null> {
    return Event.findByIdAndUpdate(id, input, {
      new: true,
      runValidators: true,
    });
  }

  /**
   * Delete an event
   */
  static async deleteEvent(id: string): Promise<boolean> {
    const result = await Event.findByIdAndDelete(id);
    return !!result; // Double Banger
  }

  /**
   * Delete events whose date has already passed and clean orphan registrations
   */
  static async deleteExpiredEvents(
    referenceDate: Date = new Date(),
  ): Promise<number> {
    const expiredEvents = await Event.find({
      date_time: { $lte: referenceDate },
    }).select("_id");

    if (!expiredEvents.length) {
      return 0;
    }

    const expiredEventIds = expiredEvents.map((event) => event._id);

    await EventRegistration.deleteMany({
      event_id: { $in: expiredEventIds },
    });

    const deleteResult = await Event.deleteMany({
      _id: { $in: expiredEventIds },
    });

    return deleteResult.deletedCount ?? 0;
  }

  /**
   * Register a user for an event (Atomic update)
   */
  static async registerForEvent(
    eventId: string,
    userId: string,
  ): Promise<IEventDocument | null> {
    const check = await Event.findById(eventId);
    if (!check) throw new Error("Event not found");
    if (!check.allows_registration)
      throw new Error("Registration is not allowed");
    if (check.is_full) throw new Error("Event is already full");

    try {
      await EventRegistration.create({ event_id: check._id, user_id: userId });
    } catch (error: any) {
      if (error?.code === 11000) {
        throw new Error("Already registered");
      }
      throw error;
    }

    const updated = await Event.findByIdAndUpdate(
      eventId,
      { $inc: { registration_count: 1 } },
      { new: true },
    );

    if (!updated) {
      await EventRegistration.deleteOne({ event_id: eventId, user_id: userId });
      throw new Error("Event not found");
    }

    return updated;
  }

  /**
   * Unregister from an event (Atomic update)
   */
  static async unregisterFromEvent(
    eventId: string,
    userId: string,
  ): Promise<IEventDocument | null> {
    const removed = await EventRegistration.deleteOne({
      event_id: eventId,
      user_id: userId,
    });

    if (removed.deletedCount === 0) {
      const check = await Event.findById(eventId);
      if (!check) throw new Error("Event not found");
      throw new Error("Not registered");
    }

    const updated = await Event.findOneAndUpdate(
      { _id: eventId, registration_count: { $gt: 0 } },
      { $inc: { registration_count: -1 } },
      { new: true },
    );

    if (!updated) {
      await Event.updateOne(
        { _id: eventId },
        { $set: { registration_count: 0 } },
      );
      return Event.findById(eventId);
    }

    return updated;
  }
}
