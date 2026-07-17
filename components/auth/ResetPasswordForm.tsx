"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { verifyPasswordResetCode, confirmPasswordReset } from "firebase/auth";
import { CheckCircle2 } from "lucide-react";
import { auth } from "@/lib/firebase/client";
import { friendlyAuthError } from "@/lib/auth/errors";
import { Button } from "@/components/ui/Button";
import { AuthField, authFieldClass } from "./AuthShell";

export function ResetPasswordForm() {
  const params = useSearchParams();
  const code = params.get("oobCode");
  const [state, setState] = useState<"verifying" | "ready" | "done" | "invalid">("verifying");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!code) {
      setState("invalid");
      return;
    }
    verifyPasswordResetCode(auth(), code)
      .then((mail) => {
        setEmail(mail);
        setState("ready");
      })
      .catch(() => setState("invalid"));
  }, [code]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const data = new FormData(e.currentTarget);
    const pw = String(data.get("password"));
    const confirm = String(data.get("confirm"));
    if (pw.length < 8) return setError("Password must be at least 8 characters.");
    if (pw !== confirm) return setError("Passwords don't match.");
    setBusy(true);
    try {
      await confirmPasswordReset(auth(), code!, pw);
      setState("done");
    } catch (err) {
      setError(friendlyAuthError(err));
      setBusy(false);
    }
  }

  if (state === "verifying")
    return <p className="text-[0.9rem] text-ink-muted">Checking your reset link…</p>;

  if (state === "invalid")
    return (
      <div className="text-center">
        <p className="text-[0.95rem] text-ink">This reset link is invalid or expired</p>
        <p className="mt-2 text-[0.88rem] text-ink-muted">Request a new one and try again.</p>
        <Link href="/forgot-password" className="mt-6 inline-block text-[0.88rem] font-semibold text-grove-300 hover:text-lime">
          Get a new link
        </Link>
      </div>
    );

  if (state === "done")
    return (
      <div className="flex flex-col items-center text-center">
        <CheckCircle2 size={32} className="text-lime" aria-hidden />
        <p className="mt-4 text-[0.95rem] text-ink">Password updated</p>
        <p className="mt-2 text-[0.88rem] text-ink-muted">You can now sign in with your new password.</p>
        <Button href="/signin" size="md" className="mt-6 rounded-full">
          Sign in
        </Button>
      </div>
    );

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <p className="text-[0.85rem] text-ink-muted">
        Resetting the password for <span className="font-semibold text-ink">{email}</span>.
      </p>
      <AuthField label="New password">
        <input name="password" type="password" required autoComplete="new-password" className={authFieldClass} placeholder="At least 8 characters" />
      </AuthField>
      <AuthField label="Confirm password">
        <input name="confirm" type="password" required autoComplete="new-password" className={authFieldClass} placeholder="Re-enter your password" />
      </AuthField>
      {error && <p className="text-[0.85rem] text-danger">{error}</p>}
      <Button type="submit" size="md" className="mt-1 w-full rounded-full" disabled={busy}>
        {busy ? "Updating…" : "Update password"}
      </Button>
    </form>
  );
}
