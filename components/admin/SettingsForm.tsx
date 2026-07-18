"use client";

import { useState } from "react";
import { Loader2, Check, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function SettingsForm({
  initialMaintenance,
  initialMessage,
}: {
  initialMaintenance: boolean;
  initialMessage: string;
}) {
  const [maintenance, setMaintenance] = useState(initialMaintenance);
  const [message, setMessage] = useState(initialMessage);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const arming = maintenance && !initialMaintenance;

  async function save() {
    // Turning maintenance ON takes the whole public site (waitlist included)
    // offline for everyone but admins — require an explicit second click.
    if (arming && !confirming) {
      setConfirming(true);
      return;
    }
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ maintenanceMode: maintenance, maintenanceMessage: message }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setSaved(true);
      setConfirming(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={maintenance}
          onChange={(e) => {
            setMaintenance(e.target.checked);
            setConfirming(false);
            setSaved(false);
          }}
          className="mt-0.5 h-4 w-4 accent-grove-500"
        />
        <span>
          <span className="block text-[0.9rem] font-semibold text-ink">Maintenance mode</span>
          <span className="block text-[0.8rem] text-ink-muted">
            Redirects every visitor to /maintenance. Admins stay exempt.
          </span>
        </span>
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-[0.82rem] font-medium text-ink-muted">Maintenance message (optional)</span>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={2}
          placeholder="We're doing quick maintenance — back shortly."
          className="rounded-xl border border-line bg-bg px-3 py-2 text-[0.85rem] text-ink placeholder:text-ink-faint focus:border-grove-500 focus:outline-none"
        />
      </label>

      {arming && (
        <p className="flex items-start gap-2 rounded-xl border border-warning/50 bg-warning/10 px-4 py-3 text-[0.83rem] text-warning">
          <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden />
          This takes the ENTIRE public site offline — including the live waitlist at mcdev.store.
          {confirming ? " Click save again to confirm." : ""}
        </p>
      )}

      {error && <p className="text-[0.85rem] text-danger">{error}</p>}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className={cn(
            "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[0.85rem] font-semibold text-white transition-colors disabled:opacity-50",
            confirming ? "bg-warning text-bg hover:opacity-90" : "bg-grove-500 hover:bg-grove-400",
          )}
        >
          {busy && <Loader2 size={14} className="animate-spin" aria-hidden />}
          {confirming ? "Yes — take the site down" : "Save settings"}
        </button>
        {saved && (
          <span className="inline-flex items-center gap-1.5 text-[0.85rem] text-grove-300">
            <Check size={15} aria-hidden />
            Saved
          </span>
        )}
      </div>
    </div>
  );
}
