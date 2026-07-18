import "server-only";
import { adminDb } from "@/lib/firebase/admin";

/**
 * Direct messaging. One conversation per pair of users (deterministic id =
 * sorted uids), with messages in a subcollection. Reads here are Admin SDK for
 * server pages; the thread view subscribes client-side for live updates.
 */

export function conversationId(a: string, b: string): string {
  return [a, b].sort().join("__");
}

export interface ConversationSummary {
  id: string;
  otherUid: string;
  otherName: string;
  otherHandle?: string;
  lastMessage: string;
  lastAt?: number;
  unread: boolean;
}

function ms(v: unknown): number | undefined {
  if (v == null) return undefined;
  if (typeof v === "number") return v;
  if (typeof (v as { toMillis?: () => number }).toMillis === "function") {
    return (v as { toMillis: () => number }).toMillis();
  }
  return undefined;
}

/** A user's conversations, most-recent first. */
export async function getConversations(uid: string): Promise<ConversationSummary[]> {
  const snap = await adminDb()
    .collection("conversations")
    .where("participants", "array-contains", uid)
    .limit(100)
    .get()
    .catch(() => null);
  const list = (snap?.docs ?? []).map((doc) => {
    const d = doc.data();
    const participants = (d.participants as string[]) ?? [];
    const otherUid = participants.find((p) => p !== uid) ?? "";
    const names = (d.participantNames as Record<string, string>) ?? {};
    const handles = (d.participantHandles as Record<string, string>) ?? {};
    const lastReadBy = (d.lastReadBy as Record<string, number>) ?? {};
    const lastAt = ms(d.lastAt);
    return {
      id: doc.id,
      otherUid,
      otherName: names[otherUid] || "User",
      otherHandle: handles[otherUid],
      lastMessage: (d.lastMessage as string) ?? "",
      lastAt,
      unread: (d.lastSenderId as string) !== uid && (lastAt ?? 0) > (lastReadBy[uid] ?? 0),
    };
  });
  return list.sort((a, b) => (b.lastAt ?? 0) - (a.lastAt ?? 0));
}

/** Resolve a target user (by uid) to their display fields for a new thread. */
export async function resolveOtherUser(
  uid: string,
): Promise<{ uid: string; name: string; handle?: string } | null> {
  const snap = await adminDb().collection("users").doc(uid).get().catch(() => null);
  if (!snap?.exists) return null;
  const d = snap.data()!;
  return {
    uid,
    name: (d.name as string) || (d.username as string) || "User",
    handle: d.username as string | undefined,
  };
}
