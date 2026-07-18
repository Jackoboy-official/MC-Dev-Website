import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";

export type NotificationType =
  | "review"
  | "follow"
  | "message"
  | "listing_approved"
  | "listing_rejected"
  | "new_work"
  | "sale"
  | "system";

/**
 * Create an in-app notification for a user (Admin SDK). Best-effort — a failed
 * notification must never break the action that triggered it. The bell + the
 * /account/notifications page read `notifications` client-side.
 */
export async function createNotification(
  userId: string | undefined,
  n: { type: NotificationType; text: string; href?: string },
): Promise<void> {
  if (!userId) return;
  try {
    await adminDb().collection("notifications").add({
      userId,
      type: n.type,
      text: n.text,
      href: n.href ?? null,
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    });
  } catch (e) {
    console.warn("[notifications] create failed:", e);
  }
}

/** Fan a notification out to many users (e.g. a creator's followers). */
export async function createNotifications(
  userIds: string[],
  n: { type: NotificationType; text: string; href?: string },
): Promise<void> {
  const db = adminDb();
  const batch = db.batch();
  for (const userId of userIds.slice(0, 450)) {
    batch.set(db.collection("notifications").doc(), {
      userId,
      type: n.type,
      text: n.text,
      href: n.href ?? null,
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (e) {
    console.warn("[notifications] fan-out failed:", e);
  }
}
