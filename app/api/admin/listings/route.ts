import { NextResponse, type NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { getAdminToken } from "@/lib/auth/admin-server";
import { MODERATION_COLLECTIONS, type ModerationCollection } from "@/lib/data/moderation";
import { logAdminAction } from "@/lib/data/admin-stats";
import { sendEmail, emailForUid, moderationDecisionHtml } from "@/lib/email/send";

export const runtime = "nodejs";

const ACTIONS = ["approve", "reject", "unpublish", "feature"] as const;
type Action = (typeof ACTIONS)[number];

/**
 * Admin listings manager actions — beyond the moderation queue's
 * pending-only flow, this can act on ANY listing: approve (→active),
 * reject (→rejected), unpublish (→pending_review, back to the queue),
 * and toggle `featured` (drives the landing rail).
 */
export async function POST(req: NextRequest) {
  const token = await getAdminToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Admins only." }, { status: 403 });

  let body: { collection?: string; id?: string; action?: Action; value?: boolean; reason?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { collection, id, action } = body;
  if (
    !collection ||
    !MODERATION_COLLECTIONS.includes(collection as ModerationCollection) ||
    !id ||
    !action ||
    !ACTIONS.includes(action)
  ) {
    return NextResponse.json({ error: "Invalid listing action." }, { status: 400 });
  }

  const ref = adminDb().collection(collection).doc(id);
  const adminName = token.email ?? token.uid;

  try {
    const snap = await ref.get();
    if (!snap.exists) return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    const name = (snap.data()?.name as string) ?? (snap.data()?.title as string) ?? id;
    const creatorId = snap.data()?.creatorId as string | undefined;

    async function notify(approved: boolean, reason?: string) {
      const email = await emailForUid(creatorId);
      if (email) {
        await sendEmail({
          to: email,
          subject: approved ? `"${name}" is now live` : `Update on "${name}"`,
          html: moderationDecisionHtml(name, approved, reason),
        });
      }
    }

    switch (action) {
      case "approve":
        await ref.update({ status: "active", moderatedBy: token.uid, moderatedAt: FieldValue.serverTimestamp() });
        await logAdminAction(token.uid, adminName, "moderation", "approve_listing", `Approved "${name}" (${collection}/${id})`);
        await notify(true);
        break;
      case "reject":
        await ref.update({
          status: "rejected",
          moderatedBy: token.uid,
          moderatedAt: FieldValue.serverTimestamp(),
          ...(body.reason ? { rejectionReason: String(body.reason).slice(0, 500) } : {}),
        });
        await logAdminAction(token.uid, adminName, "moderation", "reject_listing", `Rejected "${name}" (${collection}/${id})`);
        await notify(false, body.reason);
        break;
      case "unpublish":
        await ref.update({ status: "pending_review", moderatedBy: token.uid, moderatedAt: FieldValue.serverTimestamp() });
        await logAdminAction(token.uid, adminName, "moderation", "unpublish_listing", `Unpublished "${name}" back to review (${collection}/${id})`);
        break;
      case "feature":
        await ref.update({ featured: body.value === true });
        await logAdminAction(
          token.uid, adminName, "config", "feature_listing",
          `${body.value ? "Featured" : "Unfeatured"} "${name}" (${collection}/${id})`,
        );
        break;
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/listings] error:", err);
    return NextResponse.json({ error: "Could not update the listing." }, { status: 500 });
  }
}
