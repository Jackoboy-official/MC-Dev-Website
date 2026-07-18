import { NextResponse, type NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { getAdminToken } from "@/lib/auth/admin-server";
import { logAdminAction } from "@/lib/data/admin-stats";
import { AD_DAY_MS } from "@/lib/data/ads";
import { sendEmail, emailForUid } from "@/lib/email/send";

export const runtime = "nodejs";

/**
 * Admin moderation of ad campaigns. Approve sets the campaign live and stamps
 * its run window (now → now + durationDays). Reject refunds the full credit
 * spend back to the advertiser (atomically) and records the reversal in the
 * ledger — a rejected campaign must never cost the creator anything.
 */
export async function POST(req: NextRequest) {
  const token = await getAdminToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Admins only." }, { status: 403 });

  let body: { id?: string; action?: "approve" | "reject"; reason?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const { id, action } = body;
  if (!id || (action !== "approve" && action !== "reject")) {
    return NextResponse.json({ error: "Invalid moderation request." }, { status: 400 });
  }

  const db = adminDb();
  const ref = db.collection("ad_campaigns").doc(id);
  const adminName = token.email ?? token.uid;

  try {
    const snap = await ref.get();
    if (!snap.exists) return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
    const c = snap.data()!;
    if (c.status !== "pending_review") {
      return NextResponse.json({ error: "This campaign was already reviewed." }, { status: 409 });
    }

    if (action === "approve") {
      const now = Date.now();
      const days = typeof c.durationDays === "number" ? c.durationDays : 7;
      await ref.update({
        status: "active",
        startAt: FieldValue.serverTimestamp(),
        endAt: new Date(now + days * AD_DAY_MS),
        moderatedBy: token.uid,
        moderatedAt: FieldValue.serverTimestamp(),
      });
      await logAdminAction(token.uid, adminName, "moderation", "approve_ad", `Approved ad for "${c.listingName}"`);
    } else {
      const refund = typeof c.budgetCredits === "number" ? c.budgetCredits : 0;
      // Refund the spend and mark rejected in one transaction.
      await db.runTransaction(async (tx) => {
        tx.update(ref, {
          status: "rejected",
          rejectionReason: body.reason ? String(body.reason).slice(0, 500) : "",
          moderatedBy: token.uid,
          moderatedAt: FieldValue.serverTimestamp(),
        });
        if (refund > 0 && c.creatorId) {
          tx.update(db.collection("users").doc(c.creatorId as string), {
            promotionCredits: FieldValue.increment(refund),
          });
          tx.set(db.collection("credit_transactions").doc(), {
            userId: c.creatorId,
            type: "ad_refund",
            amount: refund,
            campaignId: id,
            createdAt: FieldValue.serverTimestamp(),
          });
        }
      });
      await logAdminAction(
        token.uid, adminName, "moderation", "reject_ad",
        `Rejected ad for "${c.listingName}" — refunded ${refund} credits`,
      );
    }

    // Notify the advertiser (best-effort).
    const email = await emailForUid(c.creatorId as string | undefined);
    if (email) {
      await sendEmail({
        to: email,
        subject: action === "approve" ? `Your promotion is live` : `Update on your promotion`,
        html:
          action === "approve"
            ? `<div style="font-family:sans-serif"><h1 style="color:#1A8049">Your campaign is running</h1><p>Your promotion for "${c.listingName}" was approved and is now live. Track impressions and clicks in your Studio → Promote.</p></div>`
            : `<div style="font-family:sans-serif"><h1 style="color:#1A8049">Your promotion wasn't approved</h1><p>Your campaign for "${c.listingName}" wasn't approved${body.reason ? `: ${body.reason}` : "."}. Your ${c.budgetCredits} credits have been refunded in full.</p></div>`,
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/ads] error:", err);
    return NextResponse.json({ error: "Could not update the campaign." }, { status: 500 });
  }
}
