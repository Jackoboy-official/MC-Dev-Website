import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";
import { MODERATION_COLLECTIONS } from "./moderation";

/**
 * Admin-side aggregations for the SHIELD dashboard. All reads go through the
 * Admin SDK (Node runtime only). Counts use Firestore aggregate queries so a
 * growing dataset doesn't mean reading every doc. Everything degrades to 0 /
 * empty — pre-launch that's the honest state.
 */

function toMillis(v: unknown): number | undefined {
  if (v == null) return undefined;
  if (typeof v === "number") return v;
  if (v instanceof Date) return v.getTime();
  if (typeof (v as { toMillis?: () => number }).toMillis === "function") {
    return (v as { toMillis: () => number }).toMillis();
  }
  return undefined;
}
export { toMillis as adminToMillis };

async function count(query: FirebaseFirestore.Query): Promise<number> {
  try {
    const snap = await query.count().get();
    return snap.data().count;
  } catch {
    return 0;
  }
}

/** Sidebar badge counts (pending moderation, open reports + DMCA, verification, ads). */
export async function getSidebarCounts(): Promise<{
  pending: number;
  openReports: number;
  verification: number;
  ads: number;
}> {
  const db = adminDb();
  const [pendingPer, reports, dmca, verification, ads] = await Promise.all([
    Promise.all(
      MODERATION_COLLECTIONS.map((c) =>
        count(db.collection(c).where("status", "==", "pending_review")),
      ),
    ),
    count(db.collection("reports").where("status", "in", ["pending", "investigating"])),
    count(db.collection("dmca_requests").where("status", "in", ["pending", "counter-filed"])),
    count(db.collection("verification_requests").where("status", "==", "pending")),
    count(db.collection("ad_campaigns").where("status", "==", "pending_review")),
  ]);
  return {
    pending: pendingPer.reduce((a, b) => a + b, 0),
    openReports: reports + dmca,
    verification,
    ads,
  };
}

export interface DayPoint {
  /** UTC midnight ms for the day. */
  day: number;
  orders: number;
  revenue: number;
}

export interface RecentOrder {
  id: string;
  buyerId?: string;
  sellerId?: string;
  itemNames: string[];
  total: number;
  status: string;
  createdAt?: number;
}

export interface ActivityEntry {
  id: string;
  type?: string;
  action?: string;
  message?: string;
  adminName?: string;
  timestamp?: number;
}

export interface DashboardStats {
  usersTotal: number;
  creatorsTotal: number;
  newUsers7d: number;
  listingsActive: number;
  listingsPending: number;
  listingsRejected: number;
  ordersTotal: number;
  revenueTotal: number;
  revenue30d: number;
  orders30d: number;
  byDay: DayPoint[]; // last 30 days, oldest → newest, zero-filled
  recentOrders: RecentOrder[];
  activity: ActivityEntry[];
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const db = adminDb();
  const now = Date.now();
  const dayMs = 86_400_000;
  const start30 = new Date(now - 29 * dayMs);
  start30.setUTCHours(0, 0, 0, 0);
  const start7 = new Date(now - 7 * dayMs);

  const [
    usersTotal,
    creatorsTotal,
    newUsers7d,
    activePer,
    pendingPer,
    rejectedPer,
    ordersTotal,
    ordersSnap,
    logsSnap,
  ] = await Promise.all([
    count(db.collection("users")),
    count(db.collection("users").where("isCreator", "==", true)),
    count(db.collection("users").where("createdAt", ">=", start7)),
    Promise.all(
      MODERATION_COLLECTIONS.map((c) => count(db.collection(c).where("status", "==", "active"))),
    ),
    Promise.all(
      MODERATION_COLLECTIONS.map((c) =>
        count(db.collection(c).where("status", "==", "pending_review")),
      ),
    ),
    Promise.all(
      MODERATION_COLLECTIONS.map((c) => count(db.collection(c).where("status", "==", "rejected"))),
    ),
    count(db.collection("orders")),
    // Recent orders: enough history for the 30-day chart + the recent table.
    db.collection("orders").orderBy("createdAt", "desc").limit(500).get().catch(() => null),
    db.collection("admin_logs").orderBy("timestamp", "desc").limit(12).get().catch(() => null),
  ]);

  // ── Orders → daily buckets (zero-filled) + revenue totals ──
  const byDayMap = new Map<number, DayPoint>();
  for (let i = 0; i < 30; i++) {
    const day = start30.getTime() + i * dayMs;
    byDayMap.set(day, { day, orders: 0, revenue: 0 });
  }
  let revenueTotal = 0;
  let revenue30d = 0;
  let orders30d = 0;
  const recentOrders: RecentOrder[] = [];

  for (const doc of ordersSnap?.docs ?? []) {
    const d = doc.data();
    const total = typeof d.total === "number" ? d.total : 0;
    const at = toMillis(d.createdAt);
    revenueTotal += total;
    if (at != null) {
      const bucket = at - ((at - start30.getTime()) % dayMs);
      const point = byDayMap.get(bucket);
      if (point) {
        point.orders += 1;
        point.revenue += total;
        revenue30d += total;
        orders30d += 1;
      }
    }
    if (recentOrders.length < 8) {
      const items = Array.isArray(d.items) ? d.items : [];
      recentOrders.push({
        id: (d.id as string) ?? doc.id,
        buyerId: d.buyerId,
        sellerId: d.sellerId,
        itemNames: items
          .map((i: Record<string, unknown>) => (i.name as string) ?? (i.title as string) ?? "")
          .filter(Boolean),
        total,
        status: (d.status as string) ?? "confirmed",
        createdAt: at,
      });
    }
  }

  const activity: ActivityEntry[] = (logsSnap?.docs ?? []).map((doc) => {
    const d = doc.data();
    return {
      id: doc.id,
      type: d.type,
      action: d.action,
      message: d.message,
      adminName: d.adminName,
      timestamp: toMillis(d.timestamp),
    };
  });

  return {
    usersTotal,
    creatorsTotal,
    newUsers7d,
    listingsActive: activePer.reduce((a, b) => a + b, 0),
    listingsPending: pendingPer.reduce((a, b) => a + b, 0),
    listingsRejected: rejectedPer.reduce((a, b) => a + b, 0),
    ordersTotal,
    revenueTotal,
    revenue30d,
    orders30d,
    byDay: [...byDayMap.values()],
    recentOrders,
    activity,
  };
}

/**
 * Audit trail — every admin mutation records what happened and who did it,
 * feeding the dashboard activity feed (`admin_logs`, same collection the
 * legacy SHIELD panel used).
 */
export async function logAdminAction(
  adminUid: string,
  adminName: string,
  type: "moderation" | "security" | "config",
  action: string,
  message: string,
): Promise<void> {
  try {
    await adminDb().collection("admin_logs").add({
      type,
      action,
      message,
      adminUid,
      adminName,
      timestamp: FieldValue.serverTimestamp(),
    });
  } catch (e) {
    console.warn("[admin] audit log failed:", e);
  }
}
