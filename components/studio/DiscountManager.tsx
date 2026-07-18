"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2, Tag } from "lucide-react";
import type { DiscountCode } from "@/lib/data/discounts";
import { cn } from "@/lib/utils/cn";

export function DiscountManager({ initial }: { initial: DiscountCode[] }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [kind, setKind] = useState<"percent" | "amount">("percent");
  const [value, setValue] = useState("10");
  const [maxUses, setMaxUses] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function call(payload: Record<string, unknown>, key: string) {
    setBusy(key);
    setError(null);
    try {
      const res = await fetch("/api/discounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      router.refresh();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const ok = await call(
      {
        action: "create",
        code,
        kind,
        value: Number(value),
        maxUses: maxUses ? Number(maxUses) : 0,
      },
      "create",
    );
    if (ok) {
      setCode("");
      setValue("10");
      setMaxUses("");
    }
  }

  return (
    <div className="mt-6 flex flex-col gap-6">
      <form onSubmit={create} className="rounded-2xl border border-line bg-surface p-5">
        <p className="mb-3 font-display text-[0.95rem] font-bold text-ink">New code</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-[0.8rem] font-medium text-ink-muted">Code</span>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
              placeholder="LAUNCH20"
              className={field}
            />
          </label>
          <div className="grid grid-cols-[1fr_5rem] gap-2">
            <label className="flex flex-col gap-1.5">
              <span className="text-[0.8rem] font-medium text-ink-muted">Type</span>
              <select value={kind} onChange={(e) => setKind(e.target.value as "percent" | "amount")} className={field}>
                <option value="percent">% off</option>
                <option value="amount">$ off</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[0.8rem] font-medium text-ink-muted">Value</span>
              <input value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className={field} />
            </label>
          </div>
        </div>
        <label className="mt-3 flex flex-col gap-1.5">
          <span className="text-[0.8rem] font-medium text-ink-muted">Max uses (blank = unlimited)</span>
          <input value={maxUses} onChange={(e) => setMaxUses(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="Unlimited" className={cn(field, "max-w-40")} />
        </label>
        {error && <p className="mt-2 text-[0.82rem] text-danger">{error}</p>}
        <div className="mt-4">
          <button type="submit" disabled={busy === "create"} className="inline-flex items-center gap-2 rounded-full bg-grove-500 px-5 py-2 text-[0.85rem] font-bold text-white hover:bg-grove-400 disabled:opacity-50">
            {busy === "create" && <Loader2 size={14} className="animate-spin" aria-hidden />}
            Create code
          </button>
        </div>
      </form>

      {initial.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line px-6 py-8 text-center text-[0.85rem] text-ink-faint">
          No codes yet.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {initial.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface p-4">
              <Tag size={16} className="text-grove-300" aria-hidden />
              <span className="font-mono text-[0.9rem] font-bold text-ink">{c.code}</span>
              <span className="text-[0.82rem] text-ink-muted">
                {c.kind === "percent" ? `${c.value}% off` : `$${c.value} off`}
              </span>
              <span className="font-mono text-[0.72rem] text-ink-faint">
                {c.uses}{c.maxUses > 0 ? `/${c.maxUses}` : ""} used
              </span>
              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => call({ action: "toggle", id: c.id, active: !c.active }, c.id)}
                  disabled={busy === c.id}
                  className={cn(
                    "rounded-lg border px-2.5 py-1.5 text-[0.76rem] font-semibold transition-colors",
                    c.active
                      ? "border-grove-400/50 bg-grove-500/15 text-grove-200"
                      : "border-line-strong text-ink-muted hover:text-ink",
                  )}
                >
                  {c.active ? "Active" : "Paused"}
                </button>
                <button
                  type="button"
                  onClick={() => call({ action: "delete", id: c.id }, c.id)}
                  disabled={busy === c.id}
                  aria-label="Delete code"
                  className="grid h-8 w-8 place-items-center rounded-lg border border-line text-ink-faint transition-colors hover:border-danger/50 hover:text-danger"
                >
                  <Trash2 size={14} aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const field =
  "rounded-xl border border-line bg-bg px-3 py-2 text-[0.88rem] text-ink placeholder:text-ink-faint focus:border-grove-500 focus:outline-none";
