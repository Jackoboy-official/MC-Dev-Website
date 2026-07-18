"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { LayoutDashboard, Library, Store, Settings, LogOut, Package, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { isAdminUser } from "@/lib/data/types";

function initials(s: string): string {
  return s.trim().slice(0, 2).toUpperCase();
}

/** Signed-in account control for the nav: avatar trigger + dropdown menu. */
export function AccountMenu() {
  const { user, profile, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  if (!user) return null;
  const handle = profile?.username;
  const name = (profile?.name as string) || profile?.username || user.displayName || user.email || "You";
  const avatar = (profile?.avatar as string) || user.photoURL || "";

  const items = [
    { href: "/account", label: "Overview", icon: LayoutDashboard },
    { href: "/account/library", label: "Library", icon: Library },
    { href: "/studio", label: "Creator studio", icon: Package },
    { href: "/account/settings", label: "Settings", icon: Settings },
    ...(handle ? [{ href: `/@${handle}`, label: "Your storefront", icon: Store }] : []),
    ...(profile && isAdminUser(profile) ? [{ href: "/admin", label: "Admin", icon: ShieldCheck }] : []),
  ];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        onClick={() => setOpen((v) => !v)}
        className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-line-strong bg-grove-800 font-display text-[0.8rem] font-bold text-lime transition-colors duration-200 ease-brand hover:border-grove-500"
      >
        {avatar ? (
          <Image src={avatar} alt="" width={40} height={40} unoptimized className="h-full w-full object-cover" />
        ) : (
          initials(name)
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+0.6rem)] w-60 overflow-hidden rounded-2xl border border-line bg-surface-raised p-1.5 shadow-2xl shadow-black/40"
        >
          <div className="px-3 py-2">
            <p className="truncate text-[0.88rem] font-semibold text-ink">{name}</p>
            {handle && <p className="truncate font-mono text-[0.72rem] text-ink-muted">@{handle}</p>}
          </div>
          <div className="my-1 h-px bg-line" />
          {items.map((it) => {
            const Icon = it.icon;
            return (
              <Link
                key={it.href}
                href={it.href}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[0.85rem] font-medium text-ink-muted transition-colors duration-200 ease-brand hover:bg-surface-hover hover:text-ink"
              >
                <Icon size={16} strokeWidth={1.75} aria-hidden />
                {it.label}
              </Link>
            );
          })}
          <div className="my-1 h-px bg-line" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              signOut();
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[0.85rem] font-medium text-ink-muted transition-colors duration-200 ease-brand hover:bg-surface-hover hover:text-ink"
          >
            <LogOut size={16} strokeWidth={1.75} aria-hidden />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
