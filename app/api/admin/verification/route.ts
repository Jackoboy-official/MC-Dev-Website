import { NextResponse, type NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { getAdminToken } from "@/lib/auth/admin-server";
import { logAdminAction } from "@/lib/data/admin-stats";
import { sendEmail, emailForUid, verificationGrantedHtml } from "@/lib/email/send";
import type { VerificationTier } from "@/lib/data/types";

export const runtime = "nodejs";

const TIERS: VerificationTier[] = ["trusted", "proven", "expert"];

/**
 * Resolve a verification request. "grant" sets the applicant's tier AND marks
 * the request approved (atomic-ish, two writes); "dismiss" just closes it.
 * Tiers remain admin-granted — this is the review side of the apply flow.
 */
export async function POST(req: NextRequest) {
  const token = await getAdminToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Admins only." }, { status: 403 });

  let body: { id?: string; action?: "grant" | "dismiss"; tier?: string; userId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { id, action } = body;
  if (!id || (action !== "grant" && action !== "dismiss")) {
    return NextResponse.json({ error: "Invalid verification action." }, { status: 400 });
  }

  const db = adminDb();
  const reqRef = db.collection("verification_requests").doc(id);
  const adminName = token.email ?? token.uid;

  try {
    const snap = await reqRef.get();
    if (!snap.exists) return NextResponse.json({ error: "Request not found." }, { status: 404 });
    const userId = (snap.data()?.userId as string) ?? body.userId;

    if (action === "grant") {
      const tier = TIERS.includes(body.tier as VerificationTier) ? (body.tier as VerificationTier) : null;
      if (!tier || !userId) {
        return NextResponse.json({ error: "A valid tier and user are required." }, { status: 400 });
      }
      await db.collection("users").doc(userId).update({
        verification: { tier, grantedAt: FieldValue.serverTimestamp(), grantedBy: token.uid },
      });
      await reqRef.update({ status: "approved", grantedTier: tier, resolvedBy: token.uid, resolvedAt: FieldValue.serverTimestamp() });
      await logAdminAction(token.uid, adminName, "moderation", "grant_verification", `Granted ${tier} to ${userId}`);

      const email = (snap.data()?.userEmail as string) || (await emailForUid(userId));
      if (email) {
        await sendEmail({
          to: email,
          subject: `You're now ${tier} verified on MC Dev`,
          html: verificationGrantedHtml(tier),
        });
      }
    } else {
      await reqRef.update({ status: "dismissed", resolvedBy: token.uid, resolvedAt: FieldValue.serverTimestamp() });
      await logAdminAction(token.uid, adminName, "moderation", "dismiss_verification", `Dismissed verification request ${id}`);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/verification] error:", err);
    return NextResponse.json({ error: "Could not update the request." }, { status: 500 });
  }
}
