"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
} from "firebase/auth";
import { auth } from "@/lib/firebase/client";
import { pushSession } from "@/lib/auth/session-client";
import { friendlyAuthError } from "@/lib/auth/errors";
import { Button } from "@/components/ui/Button";
import { AuthField, authFieldClass, AuthDivider } from "./AuthShell";
import { GoogleButton } from "./GoogleButton";
import { PasswordInput } from "./PasswordInput";

export function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/account";
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Signing in never asks for a handle — just establish the session and go.
  // Claiming a handle for a storefront is an explicit, optional step later.
  async function afterAuth() {
    await pushSession(auth().currentUser!);
    router.push(next);
  }

  async function onEmail(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const data = new FormData(e.currentTarget);
    try {
      await signInWithEmailAndPassword(
        auth(),
        String(data.get("email")).trim(),
        String(data.get("password")),
      );
      await afterAuth();
    } catch (err) {
      setError(friendlyAuthError(err));
      setBusy(false);
    }
  }

  async function onGoogle() {
    setError(null);
    setBusy(true);
    try {
      await signInWithPopup(auth(), new GoogleAuthProvider());
      await afterAuth();
    } catch (err) {
      setError(friendlyAuthError(err));
      setBusy(false);
    }
  }

  return (
    <div>
      <GoogleButton onClick={onGoogle} disabled={busy} label="Sign in with Google" />
      <AuthDivider />

      <form onSubmit={onEmail} className="flex flex-col gap-4">
        <AuthField label="Email">
          <input name="email" type="email" required autoComplete="email" className={authFieldClass} placeholder="you@example.com" />
        </AuthField>
        <AuthField
          label="Password"
          hint={
            <Link href="/forgot-password" className="mt-1 self-end text-[0.78rem] text-grove-300 hover:text-lime">
              Forgot password?
            </Link>
          }
        >
          <PasswordInput name="password" autoComplete="current-password" placeholder="••••••••" />
        </AuthField>

        {error && <p className="text-[0.85rem] text-danger">{error}</p>}

        <Button type="submit" size="md" className="mt-1 w-full rounded-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </div>
  );
}
