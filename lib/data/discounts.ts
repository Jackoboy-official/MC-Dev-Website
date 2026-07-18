import "server-only";
import { adminDb } from "@/lib/firebase/admin";

/**
 * Creator discount codes. A code belongs to one creator and applies to their
 * listings (carts are single-seller, so validation is per-seller). Validation
 * and use-counting happen server-side only — the client never sets a price.
 */

export interface DiscountCode {
  id: string;
  code: string;
  creatorId: string;
  kind: "percent" | "amount";
  value: number; // percent (1-100) or dollars off
  active: boolean;
  uses: number;
  maxUses: number; // 0 = unlimited
  expiresAt?: number | null;
  createdAt?: number;
}

function ms(v: unknown): number | undefined {
  if (v == null) return undefined;
  if (typeof v === "number") return v;
  if (typeof (v as { toMillis?: () => number }).toMillis === "function") {
    return (v as { toMillis: () => number }).toMillis();
  }
  return undefined;
}

export function normalizeCode(id: string, d: Record<string, unknown>): DiscountCode {
  return {
    id,
    code: (d.code as string) ?? "",
    creatorId: (d.creatorId as string) ?? "",
    kind: (d.kind as "percent" | "amount") ?? "percent",
    value: typeof d.value === "number" ? d.value : 0,
    active: d.active !== false,
    uses: typeof d.uses === "number" ? d.uses : 0,
    maxUses: typeof d.maxUses === "number" ? d.maxUses : 0,
    expiresAt: ms(d.expiresAt) ?? null,
    createdAt: ms(d.createdAt),
  };
}

export async function getCreatorCodes(uid: string): Promise<DiscountCode[]> {
  const snap = await adminDb()
    .collection("discount_codes")
    .where("creatorId", "==", uid)
    .limit(100)
    .get()
    .catch(() => null);
  return (snap?.docs ?? [])
    .map((d) => normalizeCode(d.id, d.data()))
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
}

/**
 * Validate a code for a given seller. Returns the usable discount doc, or null
 * with a reason. Does NOT increment — the webhook does that on completed
 * purchase.
 */
export async function validateDiscount(
  codeStr: string,
  sellerId: string,
): Promise<{ code: DiscountCode } | { error: string }> {
  const code = (codeStr || "").trim().toUpperCase();
  if (!code) return { error: "Enter a code." };
  const snap = await adminDb()
    .collection("discount_codes")
    .where("code", "==", code)
    .where("creatorId", "==", sellerId)
    .limit(1)
    .get()
    .catch(() => null);
  if (!snap || snap.empty) return { error: "That code isn't valid for this creator." };
  const dc = normalizeCode(snap.docs[0].id, snap.docs[0].data());
  if (!dc.active) return { error: "This code is no longer active." };
  if (dc.expiresAt && dc.expiresAt < Date.now()) return { error: "This code has expired." };
  if (dc.maxUses > 0 && dc.uses >= dc.maxUses) return { error: "This code has been fully used." };
  return { code: dc };
}

/** Apply a discount to a price in cents (never below zero). */
export function applyDiscountCents(priceCents: number, dc: DiscountCode): number {
  const off = dc.kind === "percent" ? Math.round((priceCents * dc.value) / 100) : dc.value * 100;
  return Math.max(0, priceCents - off);
}
