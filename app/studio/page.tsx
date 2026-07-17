"use client";

import Link from "next/link";
import { Plus, Package, CircleCheck, Clock, ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useMyListings } from "@/lib/hooks/useMyListings";

export default function StudioDashboard() {
  const { profile } = useAuth();
  const { listings } = useMyListings();
  const active = listings.filter((l) => l.status === "active").length;
  const pending = listings.filter((l) => l.status === "pending_review").length;
  const name = profile?.displayName || profile?.username || "there";

  const stats = [
    { label: "Listings", value: listings.length, icon: Package },
    { label: "Live", value: active, icon: CircleCheck },
    { label: "In review", value: pending, icon: Clock },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
            Welcome back, {name}
          </h1>
          <p className="mt-2 text-[0.98rem] text-ink-muted">Your work, your storefront, your money.</p>
        </div>
        <Link
          href="/studio/listings/new"
          className="inline-flex items-center gap-2 rounded-full bg-grove-500 px-5 py-2.5 text-[0.88rem] font-semibold text-white transition-colors hover:bg-grove-400"
        >
          <Plus size={16} aria-hidden />
          New listing
        </Link>
      </div>

      <div className="mt-8 grid grid-cols-3 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="rounded-2xl border border-line bg-surface p-5">
              <Icon size={18} className="text-grove-300" aria-hidden />
              <p className="mt-3 font-display text-2xl font-extrabold text-ink">{s.value}</p>
              <p className="text-[0.8rem] text-ink-muted">{s.label}</p>
            </div>
          );
        })}
      </div>

      {listings.length === 0 && (
        <div className="mt-8 rounded-3xl border border-dashed border-line p-10 text-center">
          <h2 className="font-display text-lg font-semibold text-ink">Publish your first listing</h2>
          <p className="mx-auto mt-2 max-w-sm text-[0.92rem] text-ink-muted">
            List a plugin, mod, model, or modpack — or offer a service. You keep 100% of every sale.
          </p>
          <Link
            href="/studio/listings/new"
            className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-line-strong px-5 py-2.5 text-[0.88rem] font-semibold text-ink transition-colors hover:border-grove-500"
          >
            Get started
            <ArrowRight size={15} aria-hidden />
          </Link>
        </div>
      )}
    </div>
  );
}
