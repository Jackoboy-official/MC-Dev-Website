"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardCheck,
  Users,
  Package,
  Receipt,
  Flag,
  Settings,
  ArrowLeft,
  ShieldCheck,
  BadgeCheck,
  Megaphone,
  Handshake,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useAuth } from "@/lib/auth/AuthProvider";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/moderation", label: "Moderation", icon: ClipboardCheck, badge: "pending" as const },
  { href: "/admin/verification", label: "Verification", icon: BadgeCheck, badge: "verification" as const },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/listings", label: "Listings", icon: Package },
  { href: "/admin/ads", label: "Ad campaigns", icon: Megaphone, badge: "ads" as const },
  { href: "/admin/orders", label: "Orders", icon: Receipt },
  { href: "/admin/escrow", label: "Escrow", icon: Handshake },
  { href: "/admin/reports", label: "Reports & DMCA", icon: Flag, badge: "reports" as const },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

/**
 * SHIELD — the admin back-office shell. Deliberately NOT the public site
 * chrome: a full-height sidebar layout, denser type, its own header. The
 * server layout has already verified the caller is an admin.
 */
export function AdminShell({
  children,
  pendingCount = 0,
  openReports = 0,
  verificationCount = 0,
  adsCount = 0,
}: {
  children: React.ReactNode;
  pendingCount?: number;
  openReports?: number;
  verificationCount?: number;
  adsCount?: number;
}) {
  const pathname = usePathname();
  const { profile, user } = useAuth();
  const name =
    (profile?.name as string) || profile?.username || user?.displayName || user?.email || "Admin";

  const badges: Record<string, number> = {
    pending: pendingCount,
    reports: openReports,
    verification: verificationCount,
    ads: adsCount,
  };

  return (
    <div className="flex min-h-screen bg-bg">
      {/* ── Sidebar ── */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-line bg-surface md:flex">
        <div className="flex items-center gap-2.5 px-5 pb-5 pt-6">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-grove-500 text-white">
            <ShieldCheck size={19} aria-hidden />
          </span>
          <div className="leading-tight">
            <p className="font-display text-[0.95rem] font-bold text-ink">SHIELD</p>
            <p className="font-mono text-[0.6rem] uppercase tracking-[0.12em] text-ink-faint">
              MC Dev admin
            </p>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-0.5 px-3">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            const badge = item.badge ? badges[item.badge] : 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[0.86rem] font-medium transition-colors duration-200 ease-brand",
                  active
                    ? "bg-grove-800/50 text-grove-100"
                    : "text-ink-muted hover:bg-surface-hover hover:text-ink",
                )}
              >
                <Icon size={17} strokeWidth={1.75} aria-hidden />
                <span className="flex-1">{item.label}</span>
                {badge > 0 && (
                  <span className="grid min-w-5 place-items-center rounded-full bg-grove-500 px-1.5 py-0.5 font-mono text-[0.62rem] font-bold text-white">
                    {badge > 99 ? "99+" : badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-line p-3">
          <p className="truncate px-3 pb-1.5 text-[0.78rem] text-ink-muted">{name}</p>
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[0.82rem] font-medium text-ink-faint transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <ArrowLeft size={15} aria-hidden />
            Back to site
          </Link>
        </div>
      </aside>

      {/* ── Content ── */}
      <div className="min-w-0 flex-1">
        {/* Mobile top bar (sidebar hidden below md) */}
        <div className="flex items-center gap-2 border-b border-line bg-surface px-4 py-3 md:hidden">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-grove-500 text-white">
            <ShieldCheck size={15} aria-hidden />
          </span>
          <span className="font-display text-[0.9rem] font-bold text-ink">SHIELD</span>
          <nav className="ml-auto flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {NAV.map((item) => {
              const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[0.78rem] font-medium",
                    active ? "bg-grove-800/50 text-grove-100" : "text-ink-muted",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mx-auto max-w-[1200px] px-5 py-7 md:px-8 md:py-9">{children}</div>
      </div>
    </div>
  );
}
