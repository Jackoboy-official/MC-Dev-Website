import { NextResponse, type NextRequest } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { getAdminToken } from "@/lib/auth/admin-server";
import { logAdminAction } from "@/lib/data/admin-stats";

export const runtime = "nodejs";

/**
 * Reports & DMCA workflow actions (ported from the legacy SHIELD data layer).
 * Reports: investigate → resolved / dismissed (+ admin notes, outcome).
 * DMCA: validated / counter-filed / resolved.
 */
const REPORT_ACTIONS: Record<string, Record<string, unknown>> = {
  investigate: { status: "investigating" },
  resolve: { status: "resolved" },
  dismiss: { status: "dismissed" },
};
const DMCA_ACTIONS: Record<string, Record<string, unknown>> = {
  validate: { status: "validated" },
  counter: { status: "counter-filed" },
  resolve: { status: "resolved" },
};

export async function POST(req: NextRequest) {
  const token = await getAdminToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Admins only." }, { status: 403 });

  let body: { kind?: string; id?: string; action?: string; notes?: string; outcome?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { kind, id, action } = body;
  const table = kind === "report" ? REPORT_ACTIONS : kind === "dmca" ? DMCA_ACTIONS : null;
  if (!table || !id || !action || !table[action]) {
    return NextResponse.json({ error: "Invalid report action." }, { status: 400 });
  }

  const collection = kind === "report" ? "reports" : "dmca_requests";
  const ref = adminDb().collection(collection).doc(id);

  try {
    const snap = await ref.get();
    if (!snap.exists) return NextResponse.json({ error: "Not found." }, { status: 404 });

    await ref.update({
      ...table[action],
      ...(body.notes !== undefined ? { adminNotes: String(body.notes).slice(0, 1000) } : {}),
      ...(body.outcome !== undefined ? { outcome: String(body.outcome).slice(0, 500) } : {}),
    });

    await logAdminAction(
      token.uid,
      token.email ?? token.uid,
      "moderation",
      `${kind}_${action}`,
      `${kind === "report" ? "Report" : "DMCA"} ${id}: ${action}`,
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/reports] error:", err);
    return NextResponse.json({ error: "Could not update." }, { status: 500 });
  }
}
