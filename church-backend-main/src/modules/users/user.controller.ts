import { Request, Response } from "express";
import { UserService } from "./user.service.js";

export class UserController {
  static async registerFcmToken(
    req: Request<{}, {}, { token?: string }>,
    res: Response,
  ) {
    try {
      const userId = req.userId;
      const token = req.body?.token?.trim();

      if (!userId) {
        res.status(401).json({ success: false, message: "Unauthorized" });
        return;
      }

      if (!token) {
        res.status(400).json({
          success: false,
          message: "token is required",
        });
        return;
      }

      await UserService.addFcmToken(userId, token);
      res.status(200).json({ success: true });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to register fcm token",
      });
    }
  }

  static async getAllUsers(req: Request, res: Response) {
    try {
      const pageRaw =
        req.query.page !== undefined ? Number(req.query.page) : undefined;
      const limitRaw =
        req.query.limit !== undefined ? Number(req.query.limit) : undefined;

      if (
        pageRaw !== undefined &&
        (!Number.isInteger(pageRaw) || pageRaw < 1)
      ) {
        res
          .status(400)
          .json({ success: false, message: "page must be a positive integer" });
        return;
      }

      if (
        limitRaw !== undefined &&
        (!Number.isInteger(limitRaw) || limitRaw < 1 || limitRaw > 100)
      ) {
        res.status(400).json({
          success: false,
          message: "limit must be an integer between 1 and 100",
        });
        return;
      }

      const page = pageRaw ?? 1;
      const limit = limitRaw ?? 10;

      const { users, total } = await UserService.getAllUsers({ page, limit });

      res.status(200).json({
        success: true,
        data: users,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      res
        .status(500)
        .json({ success: false, message: "Failed to fetch users" });
    }
  }

  static async getCurrentUser(req: Request, res: Response) {
    try {
      const userId = req.userId;
      if (!userId) {
        res.status(401).json({ success: false, message: "Unauthorized" });
        return;
      }

      const user = await UserService.findByFirebaseUid(userId);
      res.status(200).json({ success: true, data: user });
    } catch (error) {
      res
        .status(500)
        .json({ success: false, message: "Failed to fetch current user" });
    }
  }

  static async getUserById(req: Request, res: Response) {
    try {
      const userId = req.params.id;
      const user = await UserService.findByFirebaseUid(userId as string);
      if (!user) {
        res.status(404).json({ success: false, message: "User not found" });
        return;
      }
      res.status(200).json({ success: true, data: user });
    } catch (error) {
      res
        .status(500)
        .json({ success: false, message: "Failed to fetch user by ID" });
    }
  }
}
