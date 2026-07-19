"use client";

import Link from "next/link";
import { Library, Receipt, Store, Settings, MailWarning, ArrowRight, AtSign } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { isTestAccount } from "@/lib/auth/test-accounts";

export default function AccountOverviewPage() {
  const { user, profile } = useAuth();
  const name = profile?.displayName || profile?.username || user?.displayName || "there";
  const handle = profile?.username;

  const cards = [
    { href: "/account/library", icon: Library, title: "Library", body: "Your downloads and licenses" },
    { href: "/account/orders", icon: Receipt, title: "Orders", body: "Purchase history and receipts" },
    { href: handle ? `/@${handle}` : "/account/settings", icon: Store, title: "Your storefront", body: handle ? `mcdev.store/@${handle}` : "Set up your handle" },
    { href: "/account/settings", icon: Settings, title: "Settings", body: "Profile, links, and preferences" },
  ];

  return (
    <div>
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
        Welcome, {name}
      </h1>
      <p className="mt-2 text-[0.98rem] text-ink-muted">Here&apos;s everything in one place.</p>

      {profile && !profile.username && (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-grove-700/50 bg-grove-800/20 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AtSign size={20} className="mt-0.5 shrink-0 text-grove-300" aria-hidden />
            <div>
              <p className="text-[0.9rem] font-semibold text-ink">Claim your handle</p>
              <p className="text-[0.84rem] text-ink-muted">
                Get your own storefront at mcdev.store/@you — your homebase for links, work, and clients.
              </p>
            </div>
          </div>
          <Link
            href="/onboarding"
            className="shrink-0 rounded-full bg-grove-500 px-4 py-2 text-center text-[0.84rem] font-semibold text-white transition-colors hover:bg-grove-400"
          >
            Claim handle
          </Link>
        </div>
      )}

      {user && !user.emailVerified && !isTestAccount(user.email) && (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-warning/30 bg-warning/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <MailWarning size={20} className="mt-0.5 shrink-0 text-warning" aria-hidden />
            <div>
              <p className="text-[0.9rem] font-semibold text-ink">Verify your email</p>
              <p className="text-[0.84rem] text-ink-muted">
                Confirm your address to unlock buying, selling, and payouts.
              </p>
            </div>
          </div>
          <Link
            href="/verify-email"
            className="shrink-0 rounded-full border border-warning/40 px-4 py-2 text-center text-[0.84rem] font-semibold text-warning transition-colors hover:bg-warning/10"
          >
            Verify now
          </Link>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.title}
              href={c.href}
              className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 transition-all duration-200 ease-brand hover:-translate-y-0.5 hover:border-line-strong"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-grove-700/60 bg-grove-800/40 text-grove-300">
                <Icon size={20} strokeWidth={1.75} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[1rem] font-semibold text-ink">{c.title}</span>
                <span className="block truncate text-[0.83rem] text-ink-muted">{c.body}</span>
              </span>
              <ArrowRight size={16} className="shrink-0 text-ink-faint transition-transform duration-200 ease-brand group-hover:translate-x-0.5" aria-hidden />
            </Link>
          );
        })}
      </div>

      {!profile?.isCreator && (
        <div className="mt-8 flex flex-col items-start gap-4 rounded-2xl border border-grove-700/50 bg-grove-800/20 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Ready to sell your work?</h2>
            <p className="mt-1 text-[0.9rem] text-ink-muted">
              Open a free storefront and keep 100% of every sale.
            </p>
          </div>
          <Link
            href="/studio/listings/new"
            className="shrink-0 rounded-full bg-grove-500 px-5 py-2.5 text-[0.88rem] font-semibold text-white transition-colors hover:bg-grove-400"
          >
            Start selling
          </Link>
        </div>
      )}
    </div>
  );
}
