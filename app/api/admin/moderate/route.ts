import { NextResponse, type NextRequest } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { getAdminToken } from "@/lib/auth/admin-server";
import { MODERATION_COLLECTIONS, type ModerationCollection } from "@/lib/data/moderation";
import { logAdminAction } from "@/lib/data/admin-stats";
import { sendEmail, emailForUid, moderationDecisionHtml } from "@/lib/email/send";
import { createNotification } from "@/lib/data/notifications";
import { notifyFollowersOfNewWork } from "@/lib/data/follows";
import { FieldValue } from "firebase-admin/firestore";

export const runtime = "nodejs";

/**
 * Approve or reject a listing awaiting review. Admin-only: verifies the caller
 * via the session cookie against the `admin` claim OR a `role: 'admin'` user
 * doc. Approve flips `status` → `active` (the listing goes live on public
 * browse); reject flips it → `rejected`. Writes with the Admin SDK.
 */
export async function POST(req: NextRequest) {
  const token = await getAdminToken(req.cookies.get("__session")?.value);
  if (!token) {
    return NextResponse.json({ error: "Admins only." }, { status: 403 });
  }

  let body: { collection?: string; id?: string; action?: string; reason?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { collection, id, action, reason } = body;
  if (
    !collection ||
    !MODERATION_COLLECTIONS.includes(collection as ModerationCollection) ||
    !id ||
    (action !== "approve" && action !== "reject")
  ) {
    return NextResponse.json({ error: "Invalid moderation request." }, { status: 400 });
  }

  const ref = adminDb().collection(collection).doc(id);
  try {
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }
    if (snap.data()?.status !== "pending_review") {
      return NextResponse.json(
        { error: "This listing has already been reviewed." },
        { status: 409 },
      );
    }

    await ref.update({
      status: action === "approve" ? "active" : "rejected",
      moderatedBy: token.uid,
      moderatedAt: FieldValue.serverTimestamp(),
      ...(action === "reject" && reason ? { rejectionReason: String(reason).slice(0, 500) } : {}),
    });

    const name = (snap.data()?.name as string) ?? (snap.data()?.title as string) ?? id;
    await logAdminAction(
      token.uid,
      token.email ?? token.uid,
      "moderation",
      action === "approve" ? "approve_listing" : "reject_listing",
      `${action === "approve" ? "Approved" : "Rejected"} "${name}" (${collection}/${id})`,
    );

    const creatorId = snap.data()?.creatorId as string | undefined;
    const listingType = (snap.data()?.type as string) ?? "plugin";

    // Notify the creator by email (no-ops without RESEND_API_KEY)…
    const creatorEmail = await emailForUid(creatorId);
    if (creatorEmail) {
      await sendEmail({
        to: creatorEmail,
        subject: action === "approve" ? `"${name}" is now live` : `Update on "${name}"`,
        html: moderationDecisionHtml(name, action === "approve", reason),
      });
    }
    // …and in-app.
    await createNotification(creatorId, {
      type: action === "approve" ? "listing_approved" : "listing_rejected",
      text:
        action === "approve"
          ? `"${name}" was approved and is now live.`
          : `"${name}" wasn't approved${reason ? `: ${reason}` : "."}`,
      href: action === "approve" ? `/l/${listingType}/${id}` : "/studio/listings",
    });

    // When new work goes live, tell the creator's followers.
    if (action === "approve" && creatorId) {
      await notifyFollowersOfNewWork(creatorId, name, `/l/${listingType}/${id}`);
    }

    return NextResponse.json({ ok: true, status: action === "approve" ? "active" : "rejected" });
  } catch (err) {
    console.error("[admin/moderate] error:", err);
    return NextResponse.json({ error: "Could not update the listing." }, { status: 500 });
  }
}
