import { Request, Response } from "express";
import { getAllDonations } from "./donation.service.js";

/* ======================================================
   GET ALL DONATIONS (ADMIN)
====================================================== */
export const getAllDonationsController = async (
  req: Request,
  res: Response,
) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const { donations, total } = await getAllDonations(page, limit);
    res.json({ success: true, data: donations, total });
  } catch (error) {
    res.status(500).json({ message: "Failed to load donations" });
  }
};
