import { NextResponse, type NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { getAdminToken } from "@/lib/auth/admin-server";
import { createNotification } from "@/lib/data/notifications";
import { logAdminAction } from "@/lib/data/admin-stats";
import { forumCategory } from "@/lib/data/forums-shared";

export const runtime = "nodejs";

const MAX_TITLE = 120;
const MAX_BODY = 10000;

/**
 * Forum actions:
 *  - create               (signed in): new thread
 *  - reply                (signed in): reply to an unlocked thread
 *  - lock/unlock/pin/unpin/remove  (admin): SHIELD moderation, audit-logged
 */
export async function POST(req: NextRequest) {
  const cookie = req.cookies.get("__session")?.value;
  const token = await verifyFirebaseIdToken(cookie);
  if (!token) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  let body: { action?: string; id?: string; title?: string; category?: string; body?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const db = adminDb();

  try {
    const me = await db.collection("users").doc(token.uid).get();
    const u = me.data() ?? {};
    if (u.banned || u.suspended) {
      return NextResponse.json({ error: "Your account can't post right now." }, { status: 403 });
    }
    const author = {
      authorId: token.uid,
      authorName: (u.name || u.username || "Member") as string,
      authorHandle: (u.username || "") as string,
    };

    if (body.action === "create") {
      const title = String(body.title ?? "").trim().slice(0, MAX_TITLE);
      const text = String(body.body ?? "").trim().slice(0, MAX_BODY);
      const category = String(body.category ?? "");
      if (!forumCategory(category)) {
        return NextResponse.json({ error: "Pick a category." }, { status: 400 });
      }
      if (title.length < 8 || text.length < 10) {
        return NextResponse.json(
          { error: "Give your thread a real title (8+ chars) and a real post (10+ chars)." },
          { status: 400 },
        );
      }
      const ref = await db.collection("forum_threads").add({
        ...author,
        title,
        body: text,
        category,
        replyCount: 0,
        locked: false,
        pinned: false,
        createdAt: FieldValue.serverTimestamp(),
        lastReplyAt: FieldValue.serverTimestamp(),
      });
      return NextResponse.json({ ok: true, id: ref.id });
    }

    // Everything below needs a thread.
    const id = body.id;
    if (!id) return NextResponse.json({ error: "Missing thread." }, { status: 400 });
    const ref = db.collection("forum_threads").doc(id);
    const snap = await ref.get();
    if (!snap.exists) return NextResponse.json({ error: "Thread not found." }, { status: 404 });
    const thread = snap.data()!;

    if (body.action === "reply") {
      if (thread.locked) {
        return NextResponse.json({ error: "This thread is locked." }, { status: 409 });
      }
      const text = String(body.body ?? "").trim().slice(0, MAX_BODY);
      if (text.length < 2) {
        return NextResponse.json({ error: "Write something first." }, { status: 400 });
      }
      await ref.collection("replies").add({
        ...author,
        body: text,
        createdAt: FieldValue.serverTimestamp(),
      });
      await ref.update({
        replyCount: FieldValue.increment(1),
        lastReplyAt: FieldValue.serverTimestamp(),
      });
      if (thread.authorId && thread.authorId !== token.uid) {
        await createNotification(thread.authorId, {
          type: "system",
          text: `${author.authorName} replied to "${thread.title}".`,
          href: `/forums/${thread.category}/${id}`,
        });
      }
      return NextResponse.json({ ok: true });
    }

    // ── Admin moderation ──
    const admin = await getAdminToken(cookie);
    if (!admin) return NextResponse.json({ error: "Admins only." }, { status: 403 });

    const act = body.action;
    if (act === "lock" || act === "unlock") {
      await ref.update({ locked: act === "lock" });
    } else if (act === "pin" || act === "unpin") {
      await ref.update({ pinned: act === "pin" });
    } else if (act === "remove") {
      await ref.delete();
    } else {
      return NextResponse.json({ error: "Unknown action." }, { status: 400 });
    }
    await logAdminAction(
      admin.uid,
      admin.email ?? admin.uid,
      "moderation",
      `forum_${act}`,
      `${act} thread "${thread.title}" (${id})`,
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[forums] error:", err);
    return NextResponse.json({ error: "Could not complete that. Try again." }, { status: 500 });
  }
}
