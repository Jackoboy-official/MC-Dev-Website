import { adminDb } from "@/lib/firebase/admin";
import { adminToMillis } from "@/lib/data/admin-stats";
import { PageHeader, Panel } from "@/components/admin/ui";
import { UsersTable, type AdminUserRow } from "@/components/admin/UsersTable";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = (q ?? "").trim().toLowerCase();

  // Newest first; search filters the loaded window in memory (mirrors the
  // legacy panel — fine at pre-launch scale, revisit with an index later).
  const snap = await adminDb()
    .collection("users")
    .orderBy("createdAt", "desc")
    .limit(500)
    .get()
    .catch(() => null);

  let rows: AdminUserRow[] = (snap?.docs ?? []).map((doc) => {
    const d = doc.data();
    return {
      uid: doc.id,
      name: (d.name as string) || (d.displayName as string) || "",
      username: (d.username as string) || "",
      email: (d.email as string) || "",
      role: (d.role as string) || "user",
      isAdmin: d.isAdmin === true,
      isCreator: d.isCreator === true,
      banned: d.banned === true,
      suspended: d.suspended === true,
      tier: (d.verification as { tier?: string } | undefined)?.tier ?? null,
      createdAt: adminToMillis(d.createdAt),
    };
  });

  if (query) {
    rows = rows.filter(
      (r) =>
        r.name.toLowerCase().includes(query) ||
        r.email.toLowerCase().includes(query) ||
        r.username.toLowerCase().includes(query),
    );
  }

  return (
    <div>
      <PageHeader title="Users" description="Search, roles, bans, and suspensions." />
      <Panel>
        <UsersTable rows={rows} initialQuery={q ?? ""} />
      </Panel>
    </div>
  );
}
