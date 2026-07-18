"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Star, ExternalLink } from "lucide-react";
import { Table, Td, StatusChip, fmtMoney, fmtDate } from "@/components/admin/ui";
import type { AdminListing } from "@/lib/data/moderation";
import { cn } from "@/lib/utils/cn";

const TYPE_LABEL: Record<string, string> = {
  plugin: "Plugin",
  mod: "Mod",
  model: "3D Model",
  asset: "Asset",
  mix: "Modpack",
  service: "Service",
};

export function ListingsTable({ rows }: { rows: AdminListing[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(l: AdminListing, action: string, extra: Record<string, unknown> = {}) {
    const k = `${l.collection}/${l.id}:${action}`;
    setBusy(k);
    setError(null);
    try {
      const res = await fetch("/api/admin/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collection: l.collection, id: l.id, action, ...extra }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  if (rows.length === 0) {
    return <p className="py-6 text-center text-[0.82rem] text-ink-faint">No listings here yet.</p>;
  }

  return (
    <div>
      {error && (
        <p className="mb-3 rounded-xl border border-danger/40 bg-danger/10 px-4 py-2.5 text-[0.85rem] text-danger">
          {error}
        </p>
      )}
      <Table head={["Listing", "Type", "Price", "Status", "Created", ""]}>
        {rows.map((l) => {
          const k = (a: string) => busy === `${l.collection}/${l.id}:${a}`;
          return (
            <tr key={`${l.collection}/${l.id}`}>
              <Td className="max-w-[18rem]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => act(l, "feature", { value: !l.featured })}
                    disabled={k("feature")}
                    title={l.featured ? "Unfeature (landing rail)" : "Feature on the landing rail"}
                    className={cn(
                      "shrink-0 transition-colors",
                      l.featured ? "text-lime" : "text-ink-faint hover:text-ink-muted",
                    )}
                  >
                    {k("feature") ? (
                      <Loader2 size={14} className="animate-spin" aria-hidden />
                    ) : (
                      <Star size={14} fill={l.featured ? "currentColor" : "none"} aria-hidden />
                    )}
                    <span className="sr-only">{l.featured ? "Unfeature" : "Feature"}</span>
                  </button>
                  <div className="min-w-0 leading-tight">
                    <p className="truncate font-medium text-ink">{l.name}</p>
                    <p className="truncate text-[0.74rem] text-ink-muted">
                      {l.creatorName ?? l.creatorId ?? "Unknown creator"}
                    </p>
                  </div>
                </div>
              </Td>
              <Td className="whitespace-nowrap text-ink-muted">{TYPE_LABEL[l.type] ?? l.type}</Td>
              <Td className="tabular-nums">{l.price > 0 ? fmtMoney(l.price) : "Free"}</Td>
              <Td><StatusChip status={l.status} /></Td>
              <Td className="whitespace-nowrap text-ink-muted">{fmtDate(l.createdAt)}</Td>
              <Td>
                <div className="flex items-center justify-end gap-1.5">
                  <a
                    href={`/l/${l.type}/${l.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="grid h-8 w-8 place-items-center rounded-lg border border-line text-ink-muted transition-colors hover:border-line-strong hover:text-ink"
                    title="Open public page (renders once live)"
                  >
                    <ExternalLink size={13} aria-hidden />
                  </a>
                  {l.status !== "active" && (
                    <RowBtn label="Approve" working={k("approve")} onClick={() => act(l, "approve")} />
                  )}
                  {l.status === "active" && (
                    <RowBtn label="Unpublish" working={k("unpublish")} onClick={() => act(l, "unpublish")} />
                  )}
                  {l.status !== "rejected" && (
                    <RowBtn label="Reject" tone="danger" working={k("reject")} onClick={() => act(l, "reject")} />
                  )}
                </div>
              </Td>
            </tr>
          );
        })}
      </Table>
    </div>
  );
}

function RowBtn({
  label,
  onClick,
  working,
  tone = "default",
}: {
  label: string;
  onClick: () => void;
  working?: boolean;
  tone?: "default" | "danger";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={working}
      className={cn(
        "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[0.74rem] font-semibold transition-colors disabled:opacity-40",
        tone === "danger"
          ? "border-line-strong text-ink-muted hover:border-danger/60 hover:text-danger"
          : "border-line-strong text-ink-muted hover:border-grove-500 hover:text-grove-300",
      )}
    >
      {working && <Loader2 size={11} className="animate-spin" aria-hidden />}
      {label}
    </button>
  );
}
