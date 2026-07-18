"use client";

import { useState } from "react";
import Link from "next/link";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { Loader2, Check, ShieldCheck } from "lucide-react";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/lib/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { verificationTier } from "@/lib/data/types";

/**
 * Creator-facing verification request. Writes to `verification_requests` (the
 * same collection the admin review queue reads). Tiers are still granted by
 * admins — this only asks for a review, it never grants anything.
 */
export function VerificationApply() {
  const { user, profile, loading } = useAuth();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading) return null;

  const currentTier = profile ? verificationTier(profile) : null;

  if (!user) {
    return (
      <div className="mt-6 rounded-3xl border border-line bg-surface p-6 text-center">
        <p className="text-[0.95rem] text-ink-muted">
          <Link href="/signin?next=/verification" className="font-semibold text-grove-300 hover:text-lime">
            Sign in
          </Link>{" "}
          to request a verification review.
        </p>
      </div>
    );
  }

  async function submit() {
    if (!user) return;
    setBusy(true);
    setError(null);
    try {
      await addDoc(collection(db(), "verification_requests"), {
        userId: user.uid,
        userName: (profile?.name as string) || profile?.username || user.displayName || "",
        userEmail: user.email ?? "",
        handle: profile?.username ?? "",
        currentTier: currentTier ?? null,
        note: note.trim().slice(0, 1000),
        status: "pending",
        createdAt: serverTimestamp(),
      });
      setSent(true);
    } catch {
      setError("Couldn't submit your request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="mt-6 flex items-center gap-3 rounded-3xl border border-grove-700/60 bg-grove-800/30 p-6">
        <Check size={20} className="shrink-0 text-grove-300" aria-hidden />
        <p className="text-[0.95rem] text-ink">
          Request received. Our team reviews verification manually — you&apos;ll hear back by email.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 rounded-3xl border border-line bg-surface p-6">
      <div className="flex items-center gap-2.5">
        <ShieldCheck size={18} className="text-grove-300" aria-hidden />
        <h3 className="font-display text-lg font-bold text-ink">Request a review</h3>
      </div>
      <p className="mt-2 text-[0.92rem] text-ink-muted">
        {currentTier
          ? `You're currently ${currentTier}. Tell us why you're ready for the next tier.`
          : "Tell us a little about your track record. Tiers are earned through review, never bought."}
      </p>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={3}
        placeholder="Links to your work, sales history, anything that shows your track record…"
        className="mt-4 w-full resize-y rounded-xl border border-line bg-bg px-3 py-2 text-[0.9rem] text-ink placeholder:text-ink-faint focus:border-grove-500 focus:outline-none"
      />
      {error && <p className="mt-2 text-[0.85rem] text-danger">{error}</p>}
      <div className="mt-4">
        <Button type="button" size="md" className="rounded-full" disabled={busy} onClick={submit}>
          {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : "Submit for review"}
        </Button>
      </div>
    </div>
  );
}
