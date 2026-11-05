import { Request, Response } from "express";
import { AuthService } from "./auth.service.js";
import { UserService } from "../users/user.service.js";
import { RegisterInput, UpdateProfileInput } from "../users/user.types.js";
import { EventRegistration } from "../events/event.registration.model.js"; // used to count user registrations
import { toStoredPublicUrl } from "../../utils/media.js";

export class AuthController {
  /**
   * POST /auth/register
   */
  static async register(req: Request, res: Response): Promise<void> {
    try {
      const input: RegisterInput = req.body;

      // Basic validation
      if (
        !input.username ||
        !input.email ||
        !input.password ||
        !input.phone_number
      ) {
        res.status(400).json({
          success: false,
          message: "Please provide username, email, password, and phone_number",
        });
        return;
      }

      if (input.role) {
        res.status(400).json({
          success: false,
          message: "Role cannot be set during registration",
        });
        return;
      }

      const result = await AuthService.createUser(input);

      res.status(201).json({
        success: true,
        message: "User registered successfully",
        data: result,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Registration failed";
      res.status(400).json({
        success: false,
        message,
      });
    }
  }

  /**
   * POST /auth/session
   */

  static async manageSession(req: Request, res: Response): Promise<void> {
    try {
      const { idToken } = req.body;

      if (!idToken) {
        res
          .status(400)
          .json({ success: false, message: "idToken is required" });
        return;
      }

      // Pass the heavy lifting to the Service
      const user = await AuthService.verifySession(idToken);

      res.status(200).json({
        success: true,
        message: "Session verified",
        data: user,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Authentication failed";
      res.status(401).json({ success: false, message });
    }
  }

  /**
   * GET /auth/profile
   */
  static async getProfile(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const user = await AuthService.getProfile(userId);

      res.status(200).json({
        success: true,
        data: user,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to get profile";
      res.status(404).json({
        success: false,
        message,
      });
    }
  }

  /**
   * PUT /auth/profile
   */
  static async updateProfile(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const rawBody =
        req.body && typeof req.body === "object"
          ? (req.body as Record<string, unknown>)
          : {};

      const allowedUpdateKeys: Array<keyof UpdateProfileInput> = [
        "username",
        "phone_number",
        "profile_image",
      ];
      const invalidFields = Object.keys(rawBody).filter(
        (field) =>
          !allowedUpdateKeys.includes(field as keyof UpdateProfileInput),
      );

      if (invalidFields.length > 0) {
        res.status(400).json({
          success: false,
          message: `Invalid field(s): ${invalidFields.join(", ")}. Allowed fields: ${allowedUpdateKeys.join(", ")}`,
        });
        return;
      }

      const updateData = rawBody as UpdateProfileInput;
      const uploadedFile = req.file as Express.Multer.File | undefined;

      // Only allow updating specific fields
      const allowedFields: UpdateProfileInput = {};
      if (
        typeof updateData.username === "string" &&
        updateData.username.trim()
      ) {
        allowedFields.username = updateData.username.trim();
      }

      if (
        typeof updateData.phone_number === "string" &&
        updateData.phone_number.trim()
      ) {
        allowedFields.phone_number = updateData.phone_number.trim();
      }

      if (uploadedFile?.filename) {
        allowedFields.profile_image = toStoredPublicUrl(uploadedFile);
      } else if (
        typeof updateData.profile_image === "string" &&
        updateData.profile_image.trim()
      ) {
        allowedFields.profile_image = updateData.profile_image.trim();
      }

      if (Object.keys(allowedFields).length === 0) {
        res.status(400).json({
          success: false,
          message:
            "Provide at least one of username, phone_number, or profile_image",
        });
        return;
      }

      const user = await UserService.updateProfile(userId, allowedFields);

      if (!user) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: "Profile updated successfully",
        data: UserService.toResponse(user),
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to update profile";
      res.status(400).json({
        success: false,
        message,
      });
    }
  }

  /**
   * GET /auth/stats
   * Returns user statistics (for Profile page)
   */
  static async getStats(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const user = await AuthService.getProfile(userId);

      // For now, just return donation stats
      // also fetch count of events the user has registered for
      const eventsCount = await EventRegistration.countDocuments({
        user_id: userId,
      });

      res.status(200).json({
        success: true,
        data: {
          total_donations: user.total_donations,
          is_premium: user.is_premium,
          events_registered: eventsCount,
        },
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to get stats";
      res.status(404).json({
        success: false,
        message,
      });
    }
  }
}
