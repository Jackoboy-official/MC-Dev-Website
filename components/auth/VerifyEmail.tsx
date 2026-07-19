"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sendEmailVerification, reload } from "firebase/auth";
import { isTestAccount } from "@/lib/auth/test-accounts";
import { MailCheck, RefreshCw } from "lucide-react";
import { auth } from "@/lib/firebase/client";
import { useAuth } from "@/lib/auth/AuthProvider";
import { pushSession } from "@/lib/auth/session-client";
import { Button } from "@/components/ui/Button";

export function VerifyEmail() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [cooldown, setCooldown] = useState(0);
  const [checking, setChecking] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  // Sellers continue into creator activation; buyers land on their account.
  const nextPath = profile?.intent === "sell" && !profile?.isCreator ? "/become-creator" : "/account";

  // If we already know the email is verified (or it's a test account with no
  // real inbox), move along.
  useEffect(() => {
    if (!loading && user && (user.emailVerified || isTestAccount(user.email))) {
      router.replace(nextPath);
    }
    if (!loading && !user) router.replace("/signin");
  }, [loading, user, router, nextPath]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function resend() {
    if (!user || cooldown > 0) return;
    try {
      await sendEmailVerification(user);
      setMsg("Sent — check your inbox again.");
      setCooldown(45);
    } catch {
      setMsg("Couldn't resend just now. Try again in a moment.");
    }
  }

  async function check() {
    if (!user) return;
    setChecking(true);
    setMsg(null);
    await reload(user);
    if (user.emailVerified) {
      await pushSession(user);
      router.replace(nextPath);
    } else {
      setMsg("Not verified yet. Click the link in your email, then check again.");
      setChecking(false);
    }
  }

  return (
    <div className="flex flex-col items-center text-center">
      <MailCheck size={36} className="text-grove-300" aria-hidden />
      <p className="mt-5 text-[0.95rem] leading-relaxed text-ink-muted">
        We sent a verification link to{" "}
        <span className="font-semibold text-ink">{user?.email ?? "your email"}</span>. Click it to
        activate your account.
      </p>

      <Button onClick={check} size="md" className="mt-7 w-full rounded-full" disabled={checking}>
        {checking ? "Checking…" : "I've verified — continue"}
      </Button>

      <button
        type="button"
        onClick={resend}
        disabled={cooldown > 0}
        className="mt-4 inline-flex items-center gap-1.5 text-[0.85rem] font-medium text-grove-300 transition-colors hover:text-lime disabled:text-ink-faint"
      >
        <RefreshCw size={14} aria-hidden />
        {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend the email"}
      </button>

      {msg && <p className="mt-3 text-[0.82rem] text-ink-muted">{msg}</p>}
    </div>
  );
}
