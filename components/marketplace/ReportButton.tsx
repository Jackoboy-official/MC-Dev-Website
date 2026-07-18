"use client";

import { useState } from "react";
import Link from "next/link";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { Flag, Loader2, Check, X } from "lucide-react";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/lib/auth/AuthProvider";

const REASONS = [
  "Stolen or copied work",
  "Malware or unsafe file",
  "Misleading or broken listing",
  "Inappropriate content",
  "Spam or scam",
  "Other",
];

/**
 * File a report against a listing (or any target) → the `reports` collection
 * the SHIELD admin queue reads. Signed-in only (rules require auth); a report
 * is a moderation signal, never an automatic takedown.
 */
export function ReportButton({
  targetId,
  targetName,
  targetType = "listing",
  creatorId,
}: {
  targetId: string;
  targetName: string;
  targetType?: string;
  creatorId?: string;
}) {
  const { user, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!user) return;
    setBusy(true);
    setError(null);
    try {
      await addDoc(collection(db(), "reports"), {
        reason,
        details: details.trim().slice(0, 1000),
        targetId,
        targetType,
        targetName,
        creatorId: creatorId ?? null,
        reporterId: user.uid,
        reporterName: (profile?.name as string) || profile?.username || user.email || "",
        status: "pending",
        createdAt: serverTimestamp(),
      });
      setSent(true);
    } catch {
      setError("Couldn't submit your report. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setSent(false);
          setError(null);
        }}
        className="mt-4 flex w-full items-center justify-center gap-1.5 text-[0.78rem] text-ink-faint transition-colors hover:text-ink-muted"
      >
        <Flag size={12} aria-hidden />
        Report this {targetType}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
          onClick={() => setOpen(false)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Report ${targetName}`}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-line bg-surface-raised p-5 shadow-2xl shadow-black/50"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-ink">Report listing</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="text-ink-faint hover:text-ink">
                <X size={18} aria-hidden />
              </button>
            </div>

            {sent ? (
              <div className="mt-4 flex items-center gap-2.5 text-[0.9rem] text-ink">
                <Check size={18} className="text-grove-300" aria-hidden />
                Thanks — our team will review this report.
              </div>
            ) : !user ? (
              <p className="mt-4 text-[0.9rem] text-ink-muted">
                <Link href="/signin" className="font-semibold text-grove-300 hover:text-lime">
                  Sign in
                </Link>{" "}
                to report a listing.
              </p>
            ) : (
              <div className="mt-4 flex flex-col gap-3">
                <p className="truncate text-[0.82rem] text-ink-muted">Reporting: <span className="text-ink">{targetName}</span></p>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[0.78rem] font-medium text-ink-muted">Reason</span>
                  <select
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="rounded-xl border border-line bg-bg px-3 py-2 text-[0.88rem] text-ink focus:border-grove-500 focus:outline-none"
                  >
                    {REASONS.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </label>
                <textarea
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  rows={3}
                  placeholder="Add any details that help us investigate (optional)."
                  className="resize-y rounded-xl border border-line bg-bg px-3 py-2 text-[0.88rem] text-ink placeholder:text-ink-faint focus:border-grove-500 focus:outline-none"
                />
                {error && <p className="text-[0.85rem] text-danger">{error}</p>}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-full px-4 py-2 text-[0.85rem] font-semibold text-ink-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={submit}
                    disabled={busy}
                    className="inline-flex items-center gap-2 rounded-full bg-grove-500 px-4 py-2 text-[0.85rem] font-semibold text-white hover:bg-grove-400 disabled:opacity-50"
                  >
                    {busy && <Loader2 size={14} className="animate-spin" aria-hidden />}
                    Submit report
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
