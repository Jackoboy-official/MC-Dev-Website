import { NextResponse, type NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { subscriptionTier } from "@/lib/data/types";

export const runtime = "nodejs";

/**
 * Team members (a Pro Max perk). v1 manages the member roster on the owner's
 * user doc; full delegated sign-in access (members acting on the account) is a
 * follow-up that needs custom-claim plumbing.
 */
export async function POST(req: NextRequest) {
  const token = await verifyFirebaseIdToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Sign in." }, { status: 401 });

  const db = adminDb();
  const ref = db.collection("users").doc(token.uid);
  const tier = subscriptionTier((await ref.get()).data() as never);
  if (tier !== "promax") {
    return NextResponse.json({ error: "Team seats are a Pro Max perk." }, { status: 402 });
  }

  let body: { action?: "add" | "remove"; email?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const email = (body.email || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  }

  try {
    const members = ((await ref.get()).data()?.teamMembers as { email: string }[]) ?? [];
    if (body.action === "add") {
      if (members.length >= 5) {
        return NextResponse.json({ error: "Pro Max includes up to 5 seats." }, { status: 400 });
      }
      if (members.some((m) => m.email === email)) {
        return NextResponse.json({ error: "That member is already on your team." }, { status: 409 });
      }
      await ref.update({ teamMembers: FieldValue.arrayUnion({ email, addedAt: Date.now() }) });
      return NextResponse.json({ ok: true });
    }
    if (body.action === "remove") {
      await ref.update({ teamMembers: members.filter((m) => m.email !== email) });
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    console.error("[team] error:", err);
    return NextResponse.json({ error: "Could not update the team." }, { status: 500 });
  }
}
