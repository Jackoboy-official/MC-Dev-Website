"use client";

import { useState } from "react";
import Link from "next/link";
import { sendPasswordResetEmail } from "firebase/auth";
import { MailCheck } from "lucide-react";
import { auth } from "@/lib/firebase/client";
import { friendlyAuthError } from "@/lib/auth/errors";
import { Button } from "@/components/ui/Button";
import { AuthField, authFieldClass } from "./AuthShell";

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const email = String(new FormData(e.currentTarget).get("email")).trim();
    try {
      await sendPasswordResetEmail(auth(), email);
      setSent(true);
    } catch (err) {
      setError(friendlyAuthError(err));
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center text-center">
        <MailCheck size={32} className="text-lime" aria-hidden />
        <p className="mt-4 text-[0.95rem] text-ink">Check your inbox</p>
        <p className="mt-2 text-[0.88rem] leading-relaxed text-ink-muted">
          If an account exists for that email, a reset link is on its way. It may take a minute.
        </p>
        <Link href="/signin" className="mt-6 text-[0.88rem] font-semibold text-grove-300 hover:text-lime">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <AuthField label="Email">
        <input name="email" type="email" required autoComplete="email" className={authFieldClass} placeholder="you@example.com" />
      </AuthField>
      {error && <p className="text-[0.85rem] text-danger">{error}</p>}
      <Button type="submit" size="md" className="mt-1 w-full rounded-full" disabled={busy}>
        {busy ? "Sending…" : "Send reset link"}
      </Button>
    </form>
  );
}
