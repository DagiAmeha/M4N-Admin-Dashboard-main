import admin from "../../config/firebase.js";
import { User } from "../users/user.model.js";
import { UserService } from "../users/user.service.js";

const MAX_FCM_TOKENS_PER_REQUEST = 500;

const INVALID_TOKEN_CODES = new Set<string>([
  "messaging/invalid-registration-token",
  "messaging/registration-token-not-registered",
]);

const chunkArray = <T>(arr: T[], chunkSize: number): T[][] => {
  const chunks: T[][] = [];

  for (let i = 0; i < arr.length; i += chunkSize) {
    chunks.push(arr.slice(i, i + chunkSize));
  }

  return chunks;
};

export class NotificationService {
  static async sendToTokens(
    tokens: string[],
    title: string,
    body: string,
  ): Promise<void> {
    if (!Array.isArray(tokens) || tokens.length === 0) {
      return;
    }

    const uniqueTokens = [
      ...new Set(
        tokens
          .filter((token) => typeof token === "string")
          .map((token) => token.trim())
          .filter((token) => token.length > 0),
      ),
    ];

    if (uniqueTokens.length === 0) {
      return;
    }

    const chunks = chunkArray(uniqueTokens, MAX_FCM_TOKENS_PER_REQUEST);

    for (const chunk of chunks) {
      try {
        const message = {
          tokens: chunk,
          notification: {
            title,
            body,
          },
        };

        const messaging = admin.messaging() as any;
        const response =
          typeof messaging.sendMulticast === "function"
            ? await messaging.sendMulticast(message)
            : await messaging.sendEachForMulticast(message);

        if (response.failureCount > 0) {
          console.error(
            `FCM send partial failure: ${response.failureCount}/${chunk.length}`,
          );
        }

        const invalidTokens = response.responses
          .map((result: any, index: number) => ({
            code: result?.error?.code as string | undefined,
            token: chunk[index],
            success: result?.success as boolean,
          }))
          .filter(
            (result: { code?: string; token: string; success: boolean }) =>
              !result.success &&
              !!result.code &&
              INVALID_TOKEN_CODES.has(result.code),
          )
          .map((result: { token: string }) => result.token);

        if (invalidTokens.length > 0) {
          await Promise.allSettled(
            invalidTokens.map((token: string) =>
              UserService.removeFcmToken(token),
            ),
          );
        }
      } catch (error) {
        console.error("Error sending FCM notification:", error);
      }
    }
  }

  static async notifyAllUsers(title: string, body: string): Promise<void> {
    try {
      const users = await User.find({}, { fcmTokens: 1, _id: 0 }).lean();

      const allTokens = users.flatMap((user) =>
        Array.isArray(user.fcmTokens) ? user.fcmTokens : [],
      );

      await NotificationService.sendToTokens(allTokens, title, body);
    } catch (error) {
      console.error("Error notifying all users:", error);
    }
  }

  static async notifyUserByFirebaseUid(
    firebaseUid: string,
    title: string,
    body: string,
  ): Promise<void> {
    if (!firebaseUid) {
      return;
    }

    try {
      const user = await User.findOne(
        { firebaseUid },
        { fcmTokens: 1, _id: 0 },
      ).lean();

      const tokens = Array.isArray(user?.fcmTokens) ? user.fcmTokens : [];

      await NotificationService.sendToTokens(tokens, title, body);
    } catch (error) {
      console.error("Error notifying user:", error);
    }
  }
}
