import { Request, Response, NextFunction } from "express";
import admin from "../../config/firebase.js";
import { UserService } from "../users/user.service.js";

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      userId?: string;
      userRole?: "user" | "admin";
      email?: string;
      emailVerified?: boolean;
    }
  }
}

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Access denied. No token provided.",
      });
      return;
    }

    const token = authHeader.split(" ")[1];

    const decodedToken = await admin.auth().verifyIdToken(token);

    req.userId = decodedToken.uid;
    req.email = decodedToken.email;
    req.emailVerified = decodedToken.email_verified ?? false;

    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

export const adminMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const dbUser = await UserService.findByFirebaseUid(req.userId);

    if (!dbUser || dbUser.role !== "admin") {
      res.status(403).json({
        success: false,
        message: "Forbidden: Admin access required",
      });
      return;
    }

    req.userRole = "admin";

    next();
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Authorization check failed",
    });
  }
};

export const requireVerifiedEmail = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!req.emailVerified) {
    res.status(403).json({
      success: false,
      message: "Please verify your email before performing this action",
    });
    return;
  }

  next();
};
