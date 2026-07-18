"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { JOB_CATEGORIES } from "@/lib/data/jobs-shared";
import { Button } from "@/components/ui/Button";
import { authFieldClass } from "@/components/auth/AuthShell";

/** Post-a-job form. Auth-gated; the API re-validates everything. */
export function JobPostForm() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) {
      router.push("/signin?next=/jobs/new");
      return;
    }
    setBusy(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "create",
          title: f.get("title"),
          category: f.get("category"),
          budgetMin: Number(f.get("budgetMin")) || 0,
          budgetMax: Number(f.get("budgetMax")) || 0,
          deadline: f.get("deadline"),
          description: f.get("description"),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push(`/jobs/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't post the job. Try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <Field label="What do you need built?">
        <input
          name="title"
          required
          minLength={8}
          maxLength={90}
          className={authFieldClass}
          placeholder="e.g. Custom dungeon-generation plugin for Paper 1.21"
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Category">
          <select name="category" className={authFieldClass}>
            {JOB_CATEGORIES.map((c) => (
              <option key={c} value={c} className="bg-surface-raised">
                {c}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Deadline" hint="Optional — when you need it by">
          <input name="deadline" type="date" className={authFieldClass} />
        </Field>
        <Field label="Budget from (USD)">
          <input name="budgetMin" type="number" min="0" step="1" className={authFieldClass} placeholder="50" />
        </Field>
        <Field label="Budget up to (USD)">
          <input name="budgetMax" type="number" min="1" step="1" required className={authFieldClass} placeholder="200" />
        </Field>
      </div>

      <Field
        label="Describe the work"
        hint="Scope, features, versions, references — the more detail, the better the quotes."
      >
        <textarea
          name="description"
          rows={8}
          required
          minLength={30}
          maxLength={4000}
          className={`${authFieldClass} resize-y`}
          placeholder="What should it do? Which server version and platform? Any examples of what you're after?"
        />
      </Field>

      {error && <p className="text-[0.85rem] text-danger">{error}</p>}

      <div className="flex items-center gap-3 border-t border-line pt-5">
        <Button type="submit" size="md" className="rounded-full" disabled={busy || loading}>
          {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : "Post job"}
        </Button>
        <span className="text-[0.78rem] text-ink-faint">
          Free to post. You only pay when you accept a quote — into escrow, not to us.
        </span>
      </div>
    </form>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[0.82rem] font-medium text-ink-muted">{label}</span>
      {children}
      {hint && <span className="text-[0.76rem] text-ink-faint">{hint}</span>}
    </label>
  );
}
