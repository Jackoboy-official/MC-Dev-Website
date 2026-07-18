import "server-only";
import { adminDb } from "@/lib/firebase/admin";

/**
 * Services escrow. Money is held by the platform after the buyer funds a job,
 * then released to the creator (Connect transfer) once the buyer approves the
 * delivered work — or refunded on a dispute. v1 is single-payment (one amount
 * per job); multi-milestone split is a noted future enhancement. All money
 * moves through the Admin SDK + Stripe on the server.
 */

export type EscrowStatus =
  | "funded" // buyer paid, held
  | "delivered" // creator submitted work, awaiting buyer approval
  | "released" // funds transferred to creator (complete)
  | "refunded" // returned to buyer
  | "disputed"; // awaiting admin resolution

export interface EscrowOrder {
  id: string;
  buyerId: string;
  buyerName?: string;
  creatorId: string;
  creatorName?: string;
  serviceId: string;
  serviceName: string;
  amount: number; // dollars
  status: EscrowStatus;
  deliveryNote?: string;
  deliveryUrl?: string;
  disputeReason?: string;
  stripePaymentIntentId?: string;
  createdAt?: number;
  deliveredAt?: number;
  releasedAt?: number;
}

function ms(v: unknown): number | undefined {
  if (v == null) return undefined;
  if (typeof v === "number") return v;
  if (typeof (v as { toMillis?: () => number }).toMillis === "function") {
    return (v as { toMillis: () => number }).toMillis();
  }
  return undefined;
}

export function normalizeEscrow(id: string, d: Record<string, unknown>): EscrowOrder {
  return {
    id,
    buyerId: (d.buyerId as string) ?? "",
    buyerName: d.buyerName as string | undefined,
    creatorId: (d.creatorId as string) ?? "",
    creatorName: d.creatorName as string | undefined,
    serviceId: (d.serviceId as string) ?? "",
    serviceName: (d.serviceName as string) ?? "Service",
    amount: typeof d.amount === "number" ? d.amount : 0,
    status: (d.status as EscrowStatus) ?? "funded",
    deliveryNote: d.deliveryNote as string | undefined,
    deliveryUrl: d.deliveryUrl as string | undefined,
    disputeReason: d.disputeReason as string | undefined,
    stripePaymentIntentId: d.stripePaymentIntentId as string | undefined,
    createdAt: ms(d.createdAt),
    deliveredAt: ms(d.deliveredAt),
    releasedAt: ms(d.releasedAt),
  };
}

async function byField(field: string, uid: string): Promise<EscrowOrder[]> {
  const snap = await adminDb()
    .collection("escrow_orders")
    .where(field, "==", uid)
    .limit(100)
    .get()
    .catch(() => null);
  return (snap?.docs ?? [])
    .map((d) => normalizeEscrow(d.id, d.data()))
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
}

/** Jobs a buyer has funded. */
export const getBuyerEscrow = (uid: string) => byField("buyerId", uid);
/** Jobs a creator has been hired for. */
export const getCreatorEscrow = (uid: string) => byField("creatorId", uid);

/** Open disputes for the admin panel. */
export async function getDisputedEscrow(): Promise<EscrowOrder[]> {
  const snap = await adminDb()
    .collection("escrow_orders")
    .where("status", "==", "disputed")
    .limit(100)
    .get()
    .catch(() => null);
  return (snap?.docs ?? [])
    .map((d) => normalizeEscrow(d.id, d.data()))
    .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
}
