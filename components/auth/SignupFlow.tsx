"use client";

import { useState } from "react";
import Link from "next/link";
import { ShoppingBag, Store, ArrowLeft, ArrowRight } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { SignUpForm } from "./SignUpForm";
import { cn } from "@/lib/utils/cn";

export type SignupIntent = "buy" | "sell";

const INTENTS: {
  key: SignupIntent;
  icon: typeof Store;
  title: string;
  body: string;
  points: string[];
}[] = [
  {
    key: "buy",
    icon: ShoppingBag,
    title: "I'm here to hire or buy",
    body: "Find plugins, mods, models, and assets — or hire a developer for custom work.",
    points: ["Instant downloads to your library", "Escrow-protected hiring", "Real reviews, earned trust"],
  },
  {
    key: "sell",
    icon: Store,
    title: "I'm here to sell",
    body: "Open a storefront, publish your work, and keep 100% of every sale.",
    points: ["0% platform fees, forever", "Your own storefront at mcdev.store/@you", "Get hired for custom work"],
  },
];

/**
 * Two-step signup: pick why you're here (buyer vs seller), then create the
 * account. The chosen intent tailors the copy, is written to the profile, and
 * carries into the Google onboarding step. Arriving with ?intent=sell (the
 * "Start selling" CTAs) skips straight to the form.
 */
export function SignupFlow({ initialIntent }: { initialIntent?: SignupIntent }) {
  const [intent, setIntent] = useState<SignupIntent | null>(initialIntent ?? null);
  const [step, setStep] = useState<1 | 2>(initialIntent ? 2 : 1);

  const heading =
    step === 1
      ? { title: "What brings you to MC Dev?", subtitle: "Pick one to get started — you can always do both." }
      : intent === "sell"
        ? { title: "Set up your storefront", subtitle: "Create your account — you keep 100% of every sale." }
        : { title: "Create your account", subtitle: "Your library, orders, and hires — all in one place." };

  return (
    <div className="mx-auto flex min-h-[80vh] w-full max-w-md flex-col justify-center px-6 py-12">
      <div className="mb-8 flex justify-center">
        <Logo />
      </div>

      <div className="rounded-3xl border border-line bg-surface-raised p-7 sm:p-8">
        {/* Step marker */}
        <div className="mb-5 flex items-center gap-2" aria-label={`Step ${step} of 2`}>
          {[1, 2].map((s) => (
            <span
              key={s}
              aria-hidden
              className={cn(
                "h-1.5 rounded-full transition-all duration-300 ease-brand",
                s === step ? "w-6 bg-lime" : "w-1.5 bg-line-strong",
              )}
            />
          ))}
        </div>

        <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-ink">
          {heading.title}
        </h1>
        <p className="mt-2 text-[0.92rem] leading-relaxed text-ink-muted">{heading.subtitle}</p>

        <div className="mt-6">
          {step === 1 ? (
            <div className="flex flex-col gap-3">
              {INTENTS.map((o) => {
                const Icon = o.icon;
                return (
                  <button
                    key={o.key}
                    type="button"
                    onClick={() => {
                      setIntent(o.key);
                      setStep(2);
                    }}
                    className="group flex items-start gap-4 rounded-2xl border border-line bg-surface p-5 text-left transition-all duration-200 ease-brand hover:-translate-y-0.5 hover:border-grove-500 hover:bg-grove-800/15"
                  >
                    <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-grove-800/60 text-lime">
                      <Icon size={20} strokeWidth={1.75} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-[1rem] font-semibold text-ink">{o.title}</span>
                        <ArrowRight
                          size={16}
                          className="shrink-0 text-ink-faint transition-transform duration-200 ease-brand group-hover:translate-x-0.5 group-hover:text-lime"
                          aria-hidden
                        />
                      </span>
                      <span className="mt-1 block text-[0.84rem] leading-relaxed text-ink-muted">{o.body}</span>
                      <span className="mt-2.5 flex flex-col gap-1">
                        {o.points.map((p) => (
                          <span key={p} className="flex items-center gap-2 text-[0.78rem] text-ink-muted">
                            <span aria-hidden className="h-1 w-1 rounded-full bg-grove-400" />
                            {p}
                          </span>
                        ))}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="mb-4 inline-flex items-center gap-1.5 text-[0.82rem] font-medium text-ink-muted transition-colors hover:text-ink"
              >
                <ArrowLeft size={14} aria-hidden />
                {intent === "sell" ? "Selling on MC Dev" : "Buying on MC Dev"} — change
              </button>
              <SignUpForm intent={intent ?? "buy"} />
            </div>
          )}
        </div>
      </div>

      <p className="mt-6 text-center text-[0.88rem] text-ink-muted">
        Already have an account?{" "}
        <Link href="/signin" className="font-semibold text-grove-300 hover:text-lime">
          Sign in
        </Link>
      </p>
    </div>
  );
}
