import "server-only";
import { adminDb } from "@/lib/firebase/admin";

/**
 * Lightweight booking. A creator publishes open time slots (stored on their
 * user doc as `calendarSlots`); a client books one, which creates an
 * `appointments` doc and removes the slot from availability. Writes go through
 * the Admin SDK (the `/api/booking` route).
 */

export interface Slot {
  id: string;
  start: number; // ms
  durationMin: number;
}

export interface Appointment {
  id: string;
  creatorId: string;
  clientId: string;
  clientName?: string;
  start: number;
  durationMin: number;
  note?: string;
  status: "requested" | "confirmed" | "declined";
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

/** A creator's published open slots (future only, sorted). */
export async function getCreatorSlots(creatorId: string): Promise<Slot[]> {
  const snap = await adminDb().collection("users").doc(creatorId).get().catch(() => null);
  const raw = (snap?.data()?.calendarSlots as Slot[]) ?? [];
  const now = Date.now();
  return raw.filter((s) => s.start > now).sort((a, b) => a.start - b.start);
}

function normalizeAppt(id: string, d: Record<string, unknown>): Appointment {
  return {
    id,
    creatorId: (d.creatorId as string) ?? "",
    clientId: (d.clientId as string) ?? "",
    clientName: d.clientName as string | undefined,
    start: ms(d.start) ?? 0,
    durationMin: typeof d.durationMin === "number" ? d.durationMin : 30,
    note: d.note as string | undefined,
    status: (d.status as Appointment["status"]) ?? "requested",
    createdAt: ms(d.createdAt),
  };
}

export async function getCreatorAppointments(creatorId: string): Promise<Appointment[]> {
  const snap = await adminDb()
    .collection("appointments")
    .where("creatorId", "==", creatorId)
    .limit(100)
    .get()
    .catch(() => null);
  return (snap?.docs ?? []).map((d) => normalizeAppt(d.id, d.data())).sort((a, b) => a.start - b.start);
}

export async function getClientAppointments(clientId: string): Promise<Appointment[]> {
  const snap = await adminDb()
    .collection("appointments")
    .where("clientId", "==", clientId)
    .limit(100)
    .get()
    .catch(() => null);
  return (snap?.docs ?? []).map((d) => normalizeAppt(d.id, d.data())).sort((a, b) => a.start - b.start);
}
