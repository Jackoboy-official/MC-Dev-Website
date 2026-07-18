import { NextResponse, type NextRequest } from "next/server";
import { Timestamp, FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { getAdminToken } from "@/lib/auth/admin-server";
import { logAdminAction } from "@/lib/data/admin-stats";
import type { VerificationTier } from "@/lib/data/types";

export const runtime = "nodejs";

const ACTIONS = ["ban", "unban", "suspend", "unsuspend", "set_creator", "set_role", "set_tier"] as const;
type Action = (typeof ACTIONS)[number];
const TIERS: VerificationTier[] = ["trusted", "proven", "expert"];

/**
 * Admin user-management actions (ported from the legacy SHIELD data layer):
 * ban / unban / suspend (+optional expiry days) / unsuspend / set_creator /
 * set_role. Every mutation writes the `admin_logs` audit trail. Admins cannot
 * ban or demote themselves — the last-admin lockout foot-gun.
 */
export async function POST(req: NextRequest) {
  const token = await getAdminToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Admins only." }, { status: 403 });

  let body: {
    uid?: string;
    action?: Action;
    reason?: string;
    days?: number;
    value?: boolean;
    role?: string;
    tier?: string | null;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { uid, action } = body;
  if (!uid || !action || !ACTIONS.includes(action)) {
    return NextResponse.json({ error: "Invalid user action." }, { status: 400 });
  }
  if (uid === token.uid && (action === "ban" || action === "suspend" || action === "set_role")) {
    return NextResponse.json({ error: "You can't do that to your own account." }, { status: 400 });
  }

  const ref = adminDb().collection("users").doc(uid);
  const adminName = token.email ?? token.uid;
  const reason = body.reason ? String(body.reason).slice(0, 500) : "";

  try {
    const snap = await ref.get();
    if (!snap.exists) return NextResponse.json({ error: "User not found." }, { status: 404 });
    const who = (snap.data()?.email as string) ?? uid;

    switch (action) {
      case "ban":
        await ref.update({ banned: true, banReason: reason });
        await logAdminAction(token.uid, adminName, "moderation", "ban_user", `Banned ${who}${reason ? ` — ${reason}` : ""}`);
        break;
      case "unban":
        await ref.update({
          banned: false,
          banReason: "",
          suspended: false,
          suspendReason: "",
          suspendExpiresAt: null,
        });
        await logAdminAction(token.uid, adminName, "moderation", "unban_user", `Unbanned ${who}`);
        break;
      case "suspend": {
        const days = typeof body.days === "number" && body.days > 0 ? Math.min(body.days, 365) : null;
        await ref.update({
          suspended: true,
          suspendReason: reason,
          suspendExpiresAt: days ? Timestamp.fromMillis(Date.now() + days * 86_400_000) : null,
        });
        await logAdminAction(
          token.uid, adminName, "moderation", "suspend_user",
          `Suspended ${who}${days ? ` for ${days}d` : ""}${reason ? ` — ${reason}` : ""}`,
        );
        break;
      }
      case "unsuspend":
        await ref.update({ suspended: false, suspendReason: "", suspendExpiresAt: null });
        await logAdminAction(token.uid, adminName, "moderation", "unsuspend_user", `Unsuspended ${who}`);
        break;
      case "set_creator":
        await ref.update({ isCreator: body.value === true });
        await logAdminAction(
          token.uid, adminName, "moderation", "set_creator",
          `${body.value ? "Promoted" : "Demoted"} ${who} ${body.value ? "to" : "from"} creator`,
        );
        break;
      case "set_role": {
        const role = body.role === "admin" ? "admin" : "user";
        await ref.update({ role, isAdmin: role === "admin" });
        await logAdminAction(token.uid, adminName, "security", "set_role", `Set role of ${who} to ${role}`);
        break;
      }
      case "set_tier": {
        // null / invalid tier revokes verification; a valid tier grants it.
        const tier = TIERS.includes(body.tier as VerificationTier) ? (body.tier as VerificationTier) : null;
        await ref.update(
          tier
            ? { verification: { tier, grantedAt: FieldValue.serverTimestamp(), grantedBy: token.uid } }
            : { verification: FieldValue.delete() },
        );
        await logAdminAction(
          token.uid, adminName, "moderation", "set_tier",
          tier ? `Granted ${who} the ${tier} tier` : `Revoked verification from ${who}`,
        );
        break;
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/users] error:", err);
    return NextResponse.json({ error: "Could not update the user." }, { status: 500 });
  }
}
