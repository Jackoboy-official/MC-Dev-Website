"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, X, Loader2, Store } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { isTestAccount } from "@/lib/auth/test-accounts";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";

/** The requirements checklist + activation button for /become-creator. */
export function BecomeCreator() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex min-h-[30vh] items-center justify-center">
        <Loader2 size={22} className="animate-spin text-ink-muted" aria-hidden />
      </div>
    );
  }

  const hasHandle = Boolean(profile?.username);
  const emailOk = Boolean(user && (user.emailVerified || isTestAccount(user.email)));
  const ready = hasHandle && emailOk && agreed;

  const checks: { ok: boolean; label: React.ReactNode }[] = [
    {
      ok: hasHandle,
      label: hasHandle ? (
        <>Handle claimed — your storefront lives at <span className="font-mono text-grove-300">mcdev.store/@{profile?.username}</span></>
      ) : (
        <>Claim your @handle in <Link href="/onboarding" className="font-semibold text-grove-300 hover:text-lime">onboarding</Link></>
      ),
    },
    {
      ok: emailOk,
      label: emailOk ? (
        "Email verified"
      ) : (
        <>Verify your email — <Link href="/verify-email" className="font-semibold text-grove-300 hover:text-lime">resend the link</Link></>
      ),
    },
  ];

  async function activate() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/creator/activate", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push("/studio");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't open your studio. Try again.");
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <ul className="flex flex-col gap-2.5">
        {checks.map((c, i) => (
          <li
            key={i}
            className={cn(
              "flex items-start gap-3 rounded-xl border p-3.5 text-[0.88rem]",
              c.ok ? "border-grove-700/60 bg-grove-800/15 text-ink" : "border-line bg-surface text-ink-muted",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                c.ok ? "bg-grove-500 text-white" : "bg-surface-hover text-ink-faint",
              )}
            >
              {c.ok ? <Check size={12} strokeWidth={3} /> : <X size={12} />}
            </span>
            <span className="leading-relaxed">{c.label}</span>
          </li>
        ))}
      </ul>

      <label className="flex items-start gap-2.5 text-[0.85rem] leading-relaxed text-ink-muted">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-grove-500"
        />
        <span>
          I&apos;ll only publish work I have the rights to sell, and I agree to the{" "}
          <Link href="/terms" className="font-semibold text-grove-300 hover:text-lime">
            creator terms
          </Link>
          .
        </span>
      </label>

      {error && <p className="text-[0.85rem] text-danger">{error}</p>}

      <Button size="md" className="w-full rounded-full" onClick={activate} disabled={!ready || busy}>
        {busy ? (
          <Loader2 size={16} className="animate-spin" aria-hidden />
        ) : (
          <>
            <Store size={16} aria-hidden />
            Open my studio
          </>
        )}
      </Button>
      <p className="-mt-2 text-center text-[0.76rem] text-ink-faint">
        Free forever. 0% fees on everything you sell.
      </p>
    </div>
  );
}
