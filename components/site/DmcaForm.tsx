"use client";

import { useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { Loader2, Check } from "lucide-react";
import { db } from "@/lib/firebase/client";
import { Button } from "@/components/ui/Button";
import { authFieldClass } from "@/components/auth/AuthShell";

/**
 * Public DMCA takedown intake → the `dmca_requests` collection the SHIELD
 * admin queue reads. Anyone can file (copyright holders often aren't users),
 * so no auth — but it requires a good-faith statement checkbox.
 */
export function DmcaForm() {
  const [form, setForm] = useState({
    claimantName: "",
    email: "",
    contentUrl: "",
    originalWork: "",
    details: "",
  });
  const [attest, setAttest] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof typeof form>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.claimantName.trim() || !form.email.trim() || !form.contentUrl.trim() || !attest) {
      setError("Please fill in your name, email, the infringing link, and confirm the statement.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await addDoc(collection(db(), "dmca_requests"), {
        claimantName: form.claimantName.trim(),
        email: form.email.trim(),
        contentUrl: form.contentUrl.trim(),
        originalWork: form.originalWork.trim().slice(0, 2000),
        details: form.details.trim().slice(0, 2000),
        goodFaith: true,
        status: "pending",
        createdAt: serverTimestamp(),
      });
      setSent(true);
    } catch {
      setError("Couldn't submit your notice. Please try again or email us.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-grove-700/60 bg-grove-800/30 p-5">
        <Check size={20} className="mt-0.5 shrink-0 text-grove-300" aria-hidden />
        <p className="text-[0.95rem] text-ink">
          Your notice has been received. We review every valid notice and will follow up at the email
          you provided.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-[0.82rem] font-medium text-ink-muted">Your name</span>
          <input value={form.claimantName} onChange={(e) => set("claimantName", e.target.value)} className={authFieldClass} placeholder="Full name" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[0.82rem] font-medium text-ink-muted">Email</span>
          <input value={form.email} onChange={(e) => set("email", e.target.value)} type="email" className={authFieldClass} placeholder="you@example.com" />
        </label>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.82rem] font-medium text-ink-muted">Link to the infringing listing</span>
        <input value={form.contentUrl} onChange={(e) => set("contentUrl", e.target.value)} className={authFieldClass} placeholder="https://mcdev.store/l/…" />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.82rem] font-medium text-ink-muted">The original work</span>
        <input value={form.originalWork} onChange={(e) => set("originalWork", e.target.value)} className={authFieldClass} placeholder="Describe or link to the work you own" />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.82rem] font-medium text-ink-muted">Anything else (optional)</span>
        <textarea value={form.details} onChange={(e) => set("details", e.target.value)} rows={3} className={`${authFieldClass} resize-y`} placeholder="Additional context" />
      </label>
      <label className="flex items-start gap-2.5 text-[0.82rem] text-ink-muted">
        <input type="checkbox" checked={attest} onChange={(e) => setAttest(e.target.checked)} className="mt-0.5 h-4 w-4 accent-grove-500" />
        <span>
          I have a good-faith belief that the use of this material is not authorized, and the
          information in this notice is accurate. I understand filing a knowingly false claim has
          consequences.
        </span>
      </label>
      {error && <p className="text-[0.85rem] text-danger">{error}</p>}
      <div>
        <Button type="submit" size="md" className="rounded-full" disabled={busy}>
          {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : "Submit notice"}
        </Button>
      </div>
    </form>
  );
}
