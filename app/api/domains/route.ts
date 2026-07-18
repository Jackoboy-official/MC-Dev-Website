import { NextResponse, type NextRequest } from "next/server";
import { promises as dns } from "node:dns";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { subscriptionTier } from "@/lib/data/types";

export const runtime = "nodejs";

/**
 * Custom-domain provisioning (a Pro/Pro Max perk). The subdomain
 * `<handle>.mcdev.store` is automatic (the proxy maps it), so this covers
 * connecting a real custom domain: add → verify a DNS TXT record → the proxy
 * then routes it to the creator's storefront. Verification is REAL (a live DNS
 * lookup), not faked.
 */
export async function POST(req: NextRequest) {
  const token = await verifyFirebaseIdToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Sign in." }, { status: 401 });

  const db = adminDb();
  const userSnap = await db.collection("users").doc(token.uid).get();
  const user = userSnap.data() || {};
  const tier = subscriptionTier(user as never);
  const handle = user.username as string | undefined;
  if (tier === "free") {
    return NextResponse.json({ error: "Custom domains are a Pro perk." }, { status: 402 });
  }
  if (!handle) {
    return NextResponse.json({ error: "Claim a handle first." }, { status: 400 });
  }

  let body: { action?: string; host?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const host = (body.host || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");

  try {
    if (body.action === "add") {
      if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) {
        return NextResponse.json({ error: "Enter a valid domain, e.g. shop.yoursite.com." }, { status: 400 });
      }
      const ref = db.collection("domains").doc(host);
      if ((await ref.get()).exists) {
        return NextResponse.json({ error: "That domain is already connected." }, { status: 409 });
      }
      await ref.set({
        uid: token.uid,
        handle,
        type: "custom",
        status: "pending",
        verifyToken: `mcdev-verify-${Math.random().toString(36).slice(2, 12)}`,
        createdAt: FieldValue.serverTimestamp(),
      });
      return NextResponse.json({ ok: true });
    }

    const ref = db.collection("domains").doc(host);
    const snap = await ref.get();
    if (!snap.exists || snap.data()?.uid !== token.uid) {
      return NextResponse.json({ error: "Domain not found." }, { status: 404 });
    }

    if (body.action === "remove") {
      await ref.delete();
      return NextResponse.json({ ok: true });
    }

    if (body.action === "verify") {
      const wanted = snap.data()?.verifyToken as string;
      let records: string[][] = [];
      try {
        records = await dns.resolveTxt(`_mcdev.${host}`);
      } catch {
        return NextResponse.json(
          { error: "No verification record found yet. DNS can take a few minutes to propagate." },
          { status: 400 },
        );
      }
      const found = records.some((chunks) => chunks.join("").includes(wanted));
      if (!found) {
        return NextResponse.json({ error: "The TXT record doesn't match yet." }, { status: 400 });
      }
      await ref.update({ status: "verified", verifiedAt: FieldValue.serverTimestamp() });
      return NextResponse.json({ ok: true, verified: true });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    console.error("[domains] error:", err);
    return NextResponse.json({ error: "Could not update the domain." }, { status: 500 });
  }
}
