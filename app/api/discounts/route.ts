import { NextResponse, type NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";

export const runtime = "nodejs";

/** Creator CRUD for discount codes (create / toggle active / delete). */
export async function POST(req: NextRequest) {
  const token = await verifyFirebaseIdToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Sign in." }, { status: 401 });

  let body: {
    action?: "create" | "toggle" | "delete";
    id?: string;
    code?: string;
    kind?: "percent" | "amount";
    value?: number;
    maxUses?: number;
    expiresInDays?: number;
    active?: boolean;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const db = adminDb();
  try {
    if (body.action === "create") {
      const code = (body.code || "").trim().toUpperCase().replace(/\s+/g, "");
      if (!/^[A-Z0-9]{3,20}$/.test(code)) {
        return NextResponse.json({ error: "Codes are 3–20 letters/numbers." }, { status: 400 });
      }
      const kind = body.kind === "amount" ? "amount" : "percent";
      const value = Math.max(1, Math.floor(Number(body.value) || 0));
      if (kind === "percent" && value > 90) {
        return NextResponse.json({ error: "Percent discounts cap at 90%." }, { status: 400 });
      }
      // Unique per creator.
      const existing = await db
        .collection("discount_codes")
        .where("creatorId", "==", token.uid)
        .where("code", "==", code)
        .limit(1)
        .get();
      if (!existing.empty) {
        return NextResponse.json({ error: "You already have a code with that name." }, { status: 409 });
      }
      await db.collection("discount_codes").add({
        code,
        creatorId: token.uid,
        kind,
        value,
        active: true,
        uses: 0,
        maxUses: Math.max(0, Math.floor(Number(body.maxUses) || 0)),
        expiresAt:
          body.expiresInDays && body.expiresInDays > 0
            ? Date.now() + body.expiresInDays * 86_400_000
            : null,
        createdAt: FieldValue.serverTimestamp(),
      });
      return NextResponse.json({ ok: true });
    }

    if (!body.id) return NextResponse.json({ error: "Missing code." }, { status: 400 });
    const ref = db.collection("discount_codes").doc(body.id);
    const snap = await ref.get();
    if (!snap.exists || snap.data()?.creatorId !== token.uid) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
    if (body.action === "toggle") {
      await ref.update({ active: body.active === true });
      return NextResponse.json({ ok: true });
    }
    if (body.action === "delete") {
      await ref.delete();
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    console.error("[discounts] error:", err);
    return NextResponse.json({ error: "Could not save the code." }, { status: 500 });
  }
}
