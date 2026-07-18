import { NextResponse, type NextRequest } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { getAdminToken } from "@/lib/auth/admin-server";
import { logAdminAction } from "@/lib/data/admin-stats";

export const runtime = "nodejs";

/**
 * Site settings (site_config/global). Currently: maintenance mode + message.
 * Maintenance gates the ENTIRE public site at the edge proxy (admins exempt) —
 * including the live waitlist — so the UI carries a hard warning before this
 * ever gets flipped.
 */
export async function POST(req: NextRequest) {
  const token = await getAdminToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Admins only." }, { status: 403 });

  let body: { maintenanceMode?: boolean; maintenanceMessage?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (typeof body.maintenanceMode !== "boolean") {
    return NextResponse.json({ error: "Invalid settings payload." }, { status: 400 });
  }

  try {
    await adminDb().collection("site_config").doc("global").set(
      {
        maintenanceMode: body.maintenanceMode,
        maintenanceMessage: String(body.maintenanceMessage ?? "").slice(0, 500),
      },
      { merge: true },
    );
    await logAdminAction(
      token.uid,
      token.email ?? token.uid,
      "config",
      "set_maintenance",
      body.maintenanceMode ? "Enabled maintenance mode" : "Disabled maintenance mode",
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/settings] error:", err);
    return NextResponse.json({ error: "Could not save settings." }, { status: 500 });
  }
}
