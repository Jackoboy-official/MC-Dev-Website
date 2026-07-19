import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import type { ForumReply, ForumThread } from "./forums-shared";

export * from "./forums-shared";

/**
 * Forums server reads (Node runtime pages). All writes go through /api/forums.
 */

function ms(v: unknown): number | undefined {
  if (v && typeof v === "object" && "toMillis" in v) {
    return (v as { toMillis(): number }).toMillis();
  }
  return typeof v === "number" ? v : undefined;
}

function toThread(id: string, x: FirebaseFirestore.DocumentData): ForumThread {
  return {
    id,
    title: x.title ?? "Untitled",
    body: x.body ?? "",
    category: x.category ?? "off-topic",
    authorId: x.authorId,
    authorName: x.authorName ?? "",
    authorHandle: x.authorHandle || undefined,
    replyCount: typeof x.replyCount === "number" ? x.replyCount : 0,
    locked: x.locked === true,
    pinned: x.pinned === true,
    createdAt: ms(x.createdAt),
    lastReplyAt: ms(x.lastReplyAt) ?? ms(x.createdAt),
  };
}

/** Threads in one category — pinned first, then most recent activity.
 *  Returns [] on a read failure (e.g. expired dev credentials) — the page
 *  shows an honest empty state instead of crashing. */
export async function getThreadsByCategory(category: string, limit = 60): Promise<ForumThread[]> {
  try {
    const snap = await adminDb()
      .collection("forum_threads")
      .where("category", "==", category)
      .limit(limit)
      .get();
    return snap.docs
      .map((d) => toThread(d.id, d.data()))
      .sort(
        (a, b) =>
          Number(b.pinned) - Number(a.pinned) || (b.lastReplyAt ?? 0) - (a.lastReplyAt ?? 0),
      );
  } catch (err) {
    console.error("[forums] getThreadsByCategory failed:", err);
    return [];
  }
}

/** The latest active threads across every category (forums landing). */
export async function getRecentThreads(limit = 12): Promise<ForumThread[]> {
  try {
    const snap = await adminDb().collection("forum_threads").limit(200).get();
    return snap.docs
      .map((d) => toThread(d.id, d.data()))
      .sort((a, b) => (b.lastReplyAt ?? 0) - (a.lastReplyAt ?? 0))
      .slice(0, limit);
  } catch (err) {
    console.error("[forums] getRecentThreads failed:", err);
    return [];
  }
}

export async function getThread(id: string): Promise<ForumThread | null> {
  const snap = await adminDb().collection("forum_threads").doc(id).get().catch(() => null);
  return snap?.exists ? toThread(snap.id, snap.data()!) : null;
}

/** Replies oldest-first (a conversation reads down). */
export async function getReplies(threadId: string): Promise<ForumReply[]> {
  const snap = await adminDb()
    .collection("forum_threads")
    .doc(threadId)
    .collection("replies")
    .get()
    .catch(() => null);
  if (!snap) return [];
  return snap.docs
    .map((d) => {
      const x = d.data();
      return {
        id: d.id,
        authorId: x.authorId,
        authorName: x.authorName ?? "",
        authorHandle: x.authorHandle || undefined,
        body: x.body ?? "",
        createdAt: ms(x.createdAt),
      };
    })
    .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
}
