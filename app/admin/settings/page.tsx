import { adminDb } from "@/lib/firebase/admin";
import { PageHeader, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/SettingsForm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const snap = await adminDb().collection("site_config").doc("global").get().catch(() => null);
  const cfg = snap?.data() ?? {};

  return (
    <div className="max-w-2xl">
      <PageHeader title="Settings" description="Platform-wide switches. Changes apply within ~30 seconds (edge cache)." />
      <Panel title="Maintenance mode">
        <SettingsForm
          initialMaintenance={cfg.maintenanceMode === true}
          initialMessage={(cfg.maintenanceMessage as string) ?? ""}
        />
      </Panel>
    </div>
  );
}
