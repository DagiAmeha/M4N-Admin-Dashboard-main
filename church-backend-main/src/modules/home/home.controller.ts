import { Request, Response } from "express";
import { HomeService } from "./home.service.js";

export class HomeController {
  static async getDashboardGraph(req: Request, res: Response) {
    try {
      const currentYear = new Date().getUTCFullYear();
      const yearQuery = req.query.year as string | undefined;

      let selectedYear = currentYear;

      if (yearQuery !== undefined) {
        const parsedYear = Number(yearQuery);

        if (
          !Number.isInteger(parsedYear) ||
          parsedYear < 1970 ||
          parsedYear > 2100
        ) {
          return res.status(400).json({
            success: false,
            message: "year must be an integer between 1970 and 2100",
          });
        }

        selectedYear = parsedYear;
      }

      const data = await HomeService.getDashboardGraphData(selectedYear);

      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      console.error("Dashboard graph error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to load dashboard graph",
      });
    }
  }

  static async getDashboard(req: Request, res: Response) {
    try {
      const data = await HomeService.getDashboardData();

      res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      console.error("Dashboard error:", error);

      res.status(500).json({
        success: false,
        message: "Failed to load dashboard",
      });
    }
  }
}
