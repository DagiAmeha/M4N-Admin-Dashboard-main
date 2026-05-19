import Purchase from "./purchase.model.js";

class PurchaseService {
  // ===============================
  // GET USER LIBRARY
  // ===============================
  static async getUserLibrary(userId: string | undefined) {
    return Purchase.find({
      userId,
      status: "completed",
    })
      .populate("book")
      .select("book") // fetch book info
      .sort({ createdAt: -1 });
  }

  // ===============================
  // GET ALL PURCHASES (admin)
  // ===============================
  static async getAllPurchases(
    options: { page?: number; limit?: number } = {},
  ) {
    const { page = 1, limit = 10 } = options;
    const skip = (page - 1) * limit;

    const [purchases, total] = await Promise.all([
      Purchase.find({ book: { $exists: true } })
        .populate("book", "title author coverImage") // fetch book info
        .populate("user", "username email") // fetch user info
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Purchase.countDocuments({}),
    ]);

    return { purchases, total };
  }

  // ===============================
  // CHECK OWNERSHIP
  // ===============================
  static async hasUserPurchasedBook(userId: string, bookId: string) {
    const purchase = await Purchase.findOne({
      userId,
      bookId,
      status: "completed",
    });

    return !!purchase; // true or false
  }
}

export default PurchaseService;
