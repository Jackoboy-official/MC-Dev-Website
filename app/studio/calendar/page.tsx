import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { getCreatorSlots, getCreatorAppointments } from "@/lib/data/booking";
import { AvailabilityManager } from "@/components/studio/AvailabilityManager";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const jar = await cookies();
  const token = await verifyFirebaseIdToken(jar.get("__session")?.value);
  if (!token) redirect("/signin?next=/studio/calendar");
  const [slots, appointments] = await Promise.all([
    getCreatorSlots(token.uid),
    getCreatorAppointments(token.uid),
  ]);

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
        Calendar
      </h1>
      <p className="mt-2 text-[0.98rem] text-ink-muted">
        Publish open slots for clients to book — for consults, pair sessions, or scoping calls.
      </p>
      <AvailabilityManager slots={slots} appointments={appointments} />
    </div>
  );
}
