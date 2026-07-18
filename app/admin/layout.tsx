import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminToken } from "@/lib/auth/admin-server";
import { getSidebarCounts } from "@/lib/data/admin-stats";

export const metadata: Metadata = {
  title: { default: "SHIELD Admin", template: "%s · SHIELD Admin" },
  robots: { index: false, follow: false },
};

/**
 * Admin back-office layout. Server-side gate (defense in depth on top of the
 * edge proxy) that also honors `role: 'admin'` — works before the Firebase
 * custom claim is ever set. Node runtime so the Admin SDK is available.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const token = await getAdminToken(jar.get("__session")?.value);
  if (!token) redirect("/");

  const counts = await getSidebarCounts().catch(() => ({
    pending: 0,
    openReports: 0,
    verification: 0,
    ads: 0,
  }));

  return (
    <AdminShell
      pendingCount={counts.pending}
      openReports={counts.openReports}
      verificationCount={counts.verification}
      adsCount={counts.ads}
    >
      {children}
    </AdminShell>
  );
}
