import { adminDb } from "@/lib/firebase/admin";
import { adminToMillis } from "@/lib/data/admin-stats";
import { PageHeader, Panel } from "@/components/admin/ui";
import { VerificationQueue, type VerificationRequestRow } from "@/components/admin/VerificationQueue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function AdminVerificationPage() {
  const snap = await adminDb()
    .collection("verification_requests")
    .where("status", "==", "pending")
    .limit(100)
    .get()
    .catch(() => null);

  const rows: VerificationRequestRow[] = (snap?.docs ?? [])
    .map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        userId: (d.userId as string) ?? "",
        userName: (d.userName as string) ?? "",
        userEmail: (d.userEmail as string) ?? "",
        handle: (d.handle as string) ?? "",
        currentTier: (d.currentTier as string) ?? null,
        note: (d.note as string) ?? "",
        createdAt: adminToMillis(d.createdAt),
      };
    })
    .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));

  return (
    <div>
      <PageHeader title="Verification" description="Creator requests for a trust tier. Tiers are earned, never sold." />
      <Panel>
        <VerificationQueue rows={rows} />
      </Panel>
    </div>
  );
}
