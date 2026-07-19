"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
  signInWithPopup,
  GoogleAuthProvider,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, updateDoc, writeBatch } from "firebase/firestore";
import { Check, X, Loader2 } from "lucide-react";
import { auth, db } from "@/lib/firebase/client";
import { pushSession } from "@/lib/auth/session-client";
import { friendlyAuthError, USERNAME_REGEX } from "@/lib/auth/errors";
import { isTestAccount } from "@/lib/auth/test-accounts";
import { Button } from "@/components/ui/Button";
import { AuthField, authFieldClass, AuthDivider } from "./AuthShell";
import { GoogleButton } from "./GoogleButton";
import { PasswordInput } from "./PasswordInput";

type NameState = "idle" | "checking" | "available" | "taken" | "invalid";

export function SignUpForm({ intent = "buy" }: { intent?: "buy" | "sell" }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [username, setUsername] = useState("");
  const [nameState, setNameState] = useState<NameState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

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
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));
    const confirm = String(data.get("confirm"));

    if (!USERNAME_REGEX.test(username))
      return setError("Username must be 3–20 characters using only letters, numbers, and underscores.");
    if (nameState === "taken") return setError("That username is taken. Try another.");
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("Passwords don't match.");
    if (!data.get("age")) return setError("You must confirm you're 13 or older.");

    setBusy(true);
    const lower = username.toLowerCase();
    try {
      const taken = await getDoc(doc(db(), "usernames", lower));
      if (taken.exists()) {
        setError("That username was just taken. Try another.");
        setBusy(false);
        return;
      }

      const cred = await createUserWithEmailAndPassword(auth(), email, password);
      await updateProfile(cred.user, { displayName: username });

      const batch = writeBatch(db());
      batch.set(doc(db(), "users", cred.user.uid), {
        username,
        usernameLower: lower,
        email,
        displayName: username,
        role: "user",
        banned: false,
        suspended: false,
        isCreator: false,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db(), "usernames", lower), {
        uid: cred.user.uid,
        createdAt: serverTimestamp(),
      });
      await batch.commit();

      // Persist the chosen intent separately — never let it block signup.
      updateDoc(doc(db(), "users", cred.user.uid), { intent }).catch(() => {});

      // Test accounts skip verification (no real inbox behind them).
      if (isTestAccount(email)) {
        await pushSession(cred.user);
        router.push(intent === "sell" ? "/become-creator" : "/account");
      } else {
        await sendEmailVerification(cred.user);
        await pushSession(cred.user);
        router.push("/verify-email");
      }
    } catch (err) {
      setError(friendlyAuthError(err));
      setBusy(false);
    }
  }

  async function onGoogle() {
    setError(null);
    setBusy(true);
    try {
      // Carry the chosen intent into the /onboarding handle-claim step.
      try {
        sessionStorage.setItem("mcdev-intent", intent);
      } catch {}
      await signInWithPopup(auth(), new GoogleAuthProvider());
      await pushSession(auth().currentUser!);
      router.push("/onboarding");
    } catch (err) {
      setError(friendlyAuthError(err));
      setBusy(false);
    }
  }

  return (
    <div>
      <GoogleButton onClick={onGoogle} disabled={busy} label="Sign up with Google" />
      <AuthDivider />

      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <AuthField
          label="Username"
          hint={<UsernameHint state={nameState} />}
        >
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint">
              @
            </span>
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

        <AuthField label="Email">
          <input name="email" type="email" required autoComplete="email" className={authFieldClass} placeholder="you@example.com" />
        </AuthField>
        <AuthField label="Password">
          <PasswordInput name="password" autoComplete="new-password" placeholder="At least 8 characters" />
        </AuthField>
        <AuthField label="Confirm password">
          <PasswordInput name="confirm" autoComplete="new-password" placeholder="Re-enter your password" />
        </AuthField>

        <label className="flex items-start gap-2.5 text-[0.82rem] text-ink-muted">
          <input name="age" type="checkbox" className="mt-0.5 h-4 w-4 accent-grove-500" />
          I confirm I&apos;m 13 or older and agree to the{" "}
          <a href="/terms" className="text-grove-300 hover:text-lime">terms</a>.
        </label>

        {error && <p className="text-[0.85rem] text-danger">{error}</p>}

        <Button type="submit" size="md" className="mt-1 w-full rounded-full" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </Button>
      </form>
    </div>
  );
}

function UsernameHint({ state }: { state: NameState }) {
  const map: Record<NameState, { text: string; cls: string } | null> = {
    idle: null,
    checking: { text: "Checking availability…", cls: "text-ink-faint" },
    available: { text: "Username is available", cls: "text-grove-300" },
    taken: { text: "That username is taken", cls: "text-danger" },
    invalid: { text: "3–20 chars: letters, numbers, and _", cls: "text-danger" },
  };
  const h = map[state];
  if (!h) return null;
  return <span className={`mt-1 text-[0.76rem] ${h.cls}`}>{h.text}</span>;
}
