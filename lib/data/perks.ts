import "server-only";
import { adminDb } from "@/lib/firebase/admin";

/** Paid-tier perks data: custom domains + team members. */

export interface CustomDomain {
  host: string;
  handle: string;
  status: "pending" | "verified";
  verifyToken: string;
  createdAt?: number;
}

export interface TeamMember {
  email: string;
  addedAt?: number;
}

function ms(v: unknown): number | undefined {
  if (v == null) return undefined;
  if (typeof v === "number") return v;
  if (typeof (v as { toMillis?: () => number }).toMillis === "function") {
    return (v as { toMillis: () => number }).toMillis();
  }
  return undefined;
}

/** Custom domains a creator has added (host is the doc id). */
export async function getCreatorDomains(uid: string): Promise<CustomDomain[]> {
  const snap = await adminDb()
    .collection("domains")
    .where("uid", "==", uid)
    .limit(25)
    .get()
    .catch(() => null);
  return (snap?.docs ?? []).map((d) => ({
    host: d.id,
    handle: (d.data().handle as string) ?? "",
    status: (d.data().status as "pending" | "verified") ?? "pending",
    verifyToken: (d.data().verifyToken as string) ?? "",
    createdAt: ms(d.data().createdAt),
  }));
}

export async function getTeam(uid: string): Promise<TeamMember[]> {
  const snap = await adminDb().collection("users").doc(uid).get().catch(() => null);
  const raw = (snap?.data()?.teamMembers as TeamMember[]) ?? [];
  return raw;
}
