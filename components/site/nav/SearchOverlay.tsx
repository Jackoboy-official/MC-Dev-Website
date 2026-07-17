"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { CATEGORIES } from "@/lib/data/categories";

/**
 * Full-screen, store-like search. Opens from the nav; keyboard-friendly
 * (autofocus, Escape to close) but built for anyone — a plain search field and
 * category shortcuts, no fabricated "trending" data.
 */
export function SearchOverlay({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const query = q.trim();
    if (!query) return;
    onClose();
    router.push(`/search?q=${encodeURIComponent(query)}`);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search the marketplace"
      className={`fixed inset-0 z-[60] flex justify-center px-4 pt-[12vh] transition-opacity duration-200 ease-brand ${
        open ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      <button
        type="button"
        aria-label="Close search"
        tabIndex={open ? 0 : -1}
        onClick={onClose}
        className={`absolute inset-0 bg-black/70 ${open ? "backdrop-blur-sm" : ""}`}
      />

      <div
        className={`relative w-full max-w-2xl transition-all duration-300 ease-brand ${
          open ? "translate-y-0" : "-translate-y-3"
        }`}
      >
        <form
          onSubmit={submit}
          className="flex items-center gap-3 rounded-2xl border border-line-strong bg-surface-raised px-4 shadow-2xl shadow-black/50"
        >
          <Search size={20} className="shrink-0 text-ink-muted" aria-hidden />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            type="search"
            enterKeyHint="search"
            placeholder="Search plugins, mods, models, or creators"
            aria-label="Search query"
            tabIndex={open ? 0 : -1}
            className="h-14 flex-1 bg-transparent text-[1.05rem] text-ink outline-none placeholder:text-ink-faint"
          />
          <button
            type="button"
            aria-label="Close search"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors duration-200 ease-brand hover:bg-surface-hover hover:text-ink"
          >
            <X size={18} aria-hidden />
          </button>
        </form>

        <div className="mt-4 flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <a
                key={cat.slug}
                href={cat.href}
                onClick={onClose}
                className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/60 px-3.5 py-2 text-[0.85rem] text-ink-muted backdrop-blur-sm transition-colors duration-200 ease-brand hover:border-grove-500 hover:text-ink"
              >
                <Icon size={15} strokeWidth={1.75} className="text-grove-300" aria-hidden />
                {cat.name}
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
}
