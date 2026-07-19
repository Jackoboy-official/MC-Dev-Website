import Link from "next/link";
import { Logo } from "./Logo";

const COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Marketplace",
    links: [
      { href: "/browse", label: "Browse all" },
      { href: "/browse/plugins", label: "Plugins" },
      { href: "/browse/mods", label: "Mods" },
      { href: "/browse/models", label: "3D Models" },
      { href: "/browse/services", label: "Hire a developer" },
      { href: "/jobs", label: "Jobs board" },
      { href: "/forums", label: "Forums" },
    ],
  },
  {
    title: "Sell",
    links: [
      { href: "/signup?intent=sell", label: "Start selling" },
      { href: "/pricing", label: "Pricing" },
      { href: "/verification", label: "Verification" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/news", label: "News" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy" },
      { href: "/dmca", label: "DMCA" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto max-w-[1120px] px-7 py-14">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <Logo />
            <p className="mt-4 max-w-[240px] text-[0.85rem] leading-relaxed text-ink-faint">
              The zero-fee marketplace for Minecraft developers. Keep every cent.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title} className="flex flex-col gap-2.5">
              <h5 className="mb-1 font-mono text-[0.7rem] font-bold uppercase tracking-[0.1em] text-ink-muted">
                {col.title}
              </h5>
              {col.links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="text-[0.85rem] text-ink-faint transition-colors hover:text-ink"
                >
                  {l.label}
                </Link>
              ))}
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-line pt-6 sm:flex-row">
          <span className="text-[0.78rem] text-ink-faint">
            © {new Date().getFullYear()} MC Dev Store. Built for creators.
          </span>
          <span className="font-mono text-[0.72rem] text-ink-faint">
            0% fees. For real.
          </span>
        </div>
      </div>
    </footer>
  );
}
