import { Request, Response } from "express";
import PurchaseService from "./purchase.service.js";

export const getMyLibrary = async (req: Request, res: Response) => {
  try {
    const userId = req.userId; // from auth middleware

    const library = await PurchaseService.getUserLibrary(userId);

    res.json({
      success: true,
      data: library,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to load library",
    });
  }
};

export const getAllPurchases = async (req: Request, res: Response) => {
  try {
    // pagination query parameters
    const pageRaw =
      req.query.page !== undefined ? Number(req.query.page) : undefined;
    const limitRaw =
      req.query.limit !== undefined ? Number(req.query.limit) : undefined;

    if (pageRaw !== undefined && (!Number.isInteger(pageRaw) || pageRaw < 1)) {
      res
        .status(400)
        .json({ success: false, message: "page must be a positive integer" });
      return;
    }

    if (
      limitRaw !== undefined &&
      (!Number.isInteger(limitRaw) || limitRaw < 1 || limitRaw > 100)
    ) {
      res
        .status(400)
        .json({
          success: false,
          message: "limit must be an integer between 1 and 100",
        });
      return;
    }

    const page = pageRaw ?? 1;
    const limit = limitRaw ?? 10;

    const { purchases, total } = await PurchaseService.getAllPurchases({
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      data: purchases,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch purchases",
    });
  }
};
