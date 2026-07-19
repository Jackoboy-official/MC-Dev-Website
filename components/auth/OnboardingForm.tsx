"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { doc, getDoc, serverTimestamp, updateDoc, writeBatch } from "firebase/firestore";
import { updateProfile } from "firebase/auth";
import { Check, X, Loader2, ShoppingBag, Store } from "lucide-react";
import { auth, db } from "@/lib/firebase/client";
import { useAuth } from "@/lib/auth/AuthProvider";
import { USERNAME_REGEX } from "@/lib/auth/errors";
import { Button } from "@/components/ui/Button";
import { AuthField, authFieldClass } from "./AuthShell";
import { cn } from "@/lib/utils/cn";

type NameState = "idle" | "checking" | "available" | "taken" | "invalid";

export function OnboardingForm() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [username, setUsername] = useState("");
  const [nameState, setNameState] = useState<NameState>("idle");
  const [intent, setIntent] = useState<"buy" | "sell">("buy");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Pick up the intent chosen on the signup step (Google path).
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem("mcdev-intent");
      if (stored === "buy" || stored === "sell") setIntent(stored);
    } catch {}
  }, []);

  // Guard: need a session; skip if a handle already exists.
  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/signin");
      return;
    }
    getDoc(doc(db(), "users", user.uid)).then((snap) => {
      if (snap.exists() && snap.data().username) router.replace("/account");
    });
  }, [loading, user, router]);

  function onUsernameChange(value: string) {
    setUsername(value);
    clearTimeout(timer.current);
    if (!value) return setNameState("idle");
    if (!USERNAME_REGEX.test(value)) return setNameState("invalid");
    setNameState("checking");
    timer.current = setTimeout(async () => {
      try {
        const snap = await getDoc(doc(db(), "usernames", value.toLowerCase()));
        setNameState(snap.exists() ? "taken" : "available");
      } catch {
        setNameState("idle");
      }
    }, 400);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!user) return;
    if (!USERNAME_REGEX.test(username))
      return setError("Handle must be 3–20 characters using only letters, numbers, and underscores.");
    if (nameState === "taken") return setError("That handle is taken. Try another.");

    setBusy(true);
    const lower = username.toLowerCase();
    try {
      const taken = await getDoc(doc(db(), "usernames", lower));
      if (taken.exists()) {
        setError("That handle was just taken. Try another.");
        setBusy(false);
        return;
      }

      await updateProfile(user, { displayName: username });
      const batch = writeBatch(db());
      batch.set(doc(db(), "users", user.uid), {
        username,
        usernameLower: lower,
        email: user.email ?? "",
        displayName: username,
        avatar: user.photoURL ?? "",
        role: "user",
        banned: false,
        suspended: false,
        isCreator: false,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db(), "usernames", lower), { uid: user.uid, createdAt: serverTimestamp() });
      await batch.commit();

      // Persist the chosen intent separately — never let it block onboarding.
      updateDoc(doc(db(), "users", user.uid), { intent }).catch(() => {});

      router.replace(intent === "sell" ? "/account?welcome=sell" : "/account");
    } catch {
      setError("Couldn't finish setting up your account. Please try again.");
      setBusy(false);
    }
  }

  const options = [
    { key: "buy" as const, icon: ShoppingBag, title: "I'm here to buy", body: "Find and download plugins, mods, and more — or hire a developer." },
    { key: "sell" as const, icon: Store, title: "I want to sell", body: "Set up a storefront and keep 100% of every sale." },
  ];

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-3">
        {options.map((o) => {
          const Icon = o.icon;
          const active = intent === o.key;
          return (
            <button
              key={o.key}
              type="button"
              onClick={() => setIntent(o.key)}
              className={cn(
                "flex items-start gap-3 rounded-2xl border p-4 text-left transition-colors duration-200 ease-brand",
                active ? "border-grove-500 bg-grove-800/25" : "border-line bg-surface hover:border-line-strong",
              )}
            >
              <span className={cn("mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", active ? "bg-grove-800 text-lime" : "bg-surface-hover text-ink-muted")}>
                <Icon size={18} strokeWidth={1.75} aria-hidden />
              </span>
              <span>
                <span className="block text-[0.92rem] font-semibold text-ink">{o.title}</span>
                <span className="block text-[0.82rem] text-ink-muted">{o.body}</span>
              </span>
            </button>
          );
        })}
      </div>

      <AuthField label="Claim your handle" hint={<HandleHint state={nameState} />}>
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint">@</span>
          <input
            value={username}
            onChange={(e) => onUsernameChange(e.target.value.trim())}
            required
            autoComplete="username"
            className={`${authFieldClass} pl-8`}
            placeholder="yourname"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2">
            {nameState === "checking" && <Loader2 size={16} className="animate-spin text-ink-faint" aria-hidden />}
            {nameState === "available" && <Check size={16} className="text-grove-400" aria-hidden />}
            {(nameState === "taken" || nameState === "invalid") && <X size={16} className="text-danger" aria-hidden />}
          </span>
        </div>
      </AuthField>
      <p className="-mt-2 text-[0.78rem] text-ink-faint">
        This becomes your storefront address: mcdev.store/@{username || "yourname"}
      </p>

      {error && <p className="text-[0.85rem] text-danger">{error}</p>}

      <Button type="submit" size="md" className="w-full rounded-full" disabled={busy || loading}>
        {busy ? "Setting up…" : "Finish setup"}
      </Button>
    </form>
  );
}

function HandleHint({ state }: { state: NameState }) {
  const map: Record<NameState, { text: string; cls: string } | null> = {
    idle: null,
    checking: { text: "Checking availability…", cls: "text-ink-faint" },
    available: { text: "That handle is available", cls: "text-grove-300" },
    taken: { text: "That handle is taken", cls: "text-danger" },
    invalid: { text: "3–20 chars: letters, numbers, and _", cls: "text-danger" },
  };
  const h = map[state];
  if (!h) return null;
  return <span className={`mt-1 text-[0.76rem] ${h.cls}`}>{h.text}</span>;
}
