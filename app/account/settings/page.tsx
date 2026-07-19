"use client";

import { useEffect, useState } from "react";
import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { Loader2, Check } from "lucide-react";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/lib/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { authFieldClass } from "@/components/auth/AuthShell";
import type { StorefrontConfig } from "@/lib/data/types";
import { orderedSectionKeys, STOREFRONT_SECTIONS, type SectionKey } from "@/lib/storefront/sections";

const LINK_FIELDS = [
  { key: "website", label: "Website", placeholder: "https://yoursite.com" },
  { key: "discord", label: "Discord", placeholder: "https://discord.gg/…" },
  { key: "youtube", label: "YouTube", placeholder: "https://youtube.com/@…" },
  { key: "twitter", label: "X / Twitter", placeholder: "https://x.com/…" },
  { key: "github", label: "GitHub", placeholder: "https://github.com/…" },
  { key: "tiktok", label: "TikTok", placeholder: "https://tiktok.com/@…" },
  { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/…" },
  { key: "twitch", label: "Twitch", placeholder: "https://twitch.tv/…" },
] as const;

const EMPTY = {
  name: "",
  bio: "",
  avatar: "",
  headline: "",
  location: "",
  accent: "#1A8049",
  banner: "",
  ctaLabel: "",
  ctaUrl: "",
  sectionOrder: STOREFRONT_SECTIONS.map((s) => s.key) as SectionKey[],
  hidden: {} as Partial<Record<SectionKey, boolean>>,
  links: Object.fromEntries(LINK_FIELDS.map((f) => [f.key, ""])) as Record<string, string>,
};

export default function SettingsPage() {
  const { user, profile } = useAuth();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    if (!profile) return;
    const links = (profile.links ?? {}) as Record<string, string>;
    const sf = (profile.storefront ?? {}) as StorefrontConfig;
    setForm({
      name: profile.name || profile.displayName || "",
      bio: profile.bio || "",
      avatar: profile.avatar || "",
      headline: sf.headline || "",
      location: sf.location || "",
      accent: sf.accent || "#1A8049",
      banner: sf.banner || "",
      ctaLabel: sf.ctaLabel || "",
      ctaUrl: sf.ctaUrl || "",
      sectionOrder: orderedSectionKeys(sf),
      hidden: {
        links: sf.hideLinks ?? false,
        listings: sf.hideListings ?? false,
        updates: sf.hideUpdates ?? false,
        about: sf.hideAbout ?? false,
      },
      links: { ...EMPTY.links, ...links },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
  }
  function setLink(key: string, value: string) {
    setForm((f) => ({ ...f, links: { ...f.links, [key]: value } }));
    setSaved(false);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setError(null);
    try {
      const links = Object.fromEntries(
        Object.entries(form.links).map(([k, v]) => [k, v.trim()]),
      );
      const storefront: StorefrontConfig = {
        headline: form.headline.trim(),
        location: form.location.trim(),
        accent: form.accent,
        banner: form.banner.trim(),
        ctaLabel: form.ctaLabel.trim(),
        ctaUrl: form.ctaUrl.trim(),
        hideLinks: form.hidden.links ?? false,
        hideListings: form.hidden.listings ?? false,
        hideUpdates: form.hidden.updates ?? false,
        hideAbout: form.hidden.about ?? false,
        sectionOrder: form.sectionOrder,
      };
      await updateDoc(doc(db(), "users", user.uid), {
        name: form.name.trim(),
        bio: form.bio.trim(),
        avatar: form.avatar.trim(),
        links,
        storefront,
        updatedAt: serverTimestamp(),
      });
      setSaved(true);
    } catch {
      setError("Couldn't save your changes. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const handle = profile?.username;

  return (
    <div className="max-w-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
          Settings
        </h1>
        {handle && (
          <a
            href={`/@${handle}`}
            target="_blank"
            rel="noreferrer"
            className="text-[0.85rem] font-semibold text-grove-300 hover:text-lime"
          >
            View your storefront →
          </a>
        )}
      </div>
      <p className="mt-2 text-[0.98rem] text-ink-muted">
        Your public profile and storefront. This is what clients see.
      </p>

      <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-8">
        {/* Profile */}
        <Section title="Profile">
          <Field label="Handle" hint="Your storefront address — can't be changed.">
            <input value={`@${handle ?? ""}`} readOnly className={`${authFieldClass} cursor-not-allowed text-ink-muted`} />
          </Field>
          <Field label="Email" hint="Managed through your sign-in.">
            <input value={user?.email ?? ""} readOnly className={`${authFieldClass} cursor-not-allowed text-ink-muted`} />
          </Field>
          <Field label="Display name">
            <input value={form.name} onChange={(e) => set("name", e.target.value)} className={authFieldClass} placeholder="Your name" />
          </Field>
          <Field label="Avatar URL">
            <input value={form.avatar} onChange={(e) => set("avatar", e.target.value)} className={authFieldClass} placeholder="https://…" />
          </Field>
          <Field label="Bio">
            <textarea value={form.bio} onChange={(e) => set("bio", e.target.value)} rows={3} className={`${authFieldClass} resize-y`} placeholder="A short line clients see under your name." />
          </Field>
        </Section>

        {/* Storefront */}
        <Section title="Storefront">
          <Field label="Tagline" hint="Overrides your bio on the storefront when set.">
            <input value={form.headline} onChange={(e) => set("headline", e.target.value)} className={authFieldClass} placeholder="Custom plugins for serious servers." />
          </Field>
          <Field label="Banner image URL">
            <input value={form.banner} onChange={(e) => set("banner", e.target.value)} className={authFieldClass} placeholder="https://… (wide image)" />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Location">
              <input value={form.location} onChange={(e) => set("location", e.target.value)} className={authFieldClass} placeholder="Remote · UTC+0" />
            </Field>
            <Field label="Accent color">
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={form.accent}
                  onChange={(e) => set("accent", e.target.value)}
                  className="h-10 w-14 shrink-0 cursor-pointer rounded-lg border border-line bg-surface"
                  aria-label="Accent color"
                />
                <input value={form.accent} onChange={(e) => set("accent", e.target.value)} className={authFieldClass} placeholder="#1A8049" />
              </div>
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Call-to-action label">
              <input value={form.ctaLabel} onChange={(e) => set("ctaLabel", e.target.value)} className={authFieldClass} placeholder="Work with me" />
            </Field>
            <Field label="Call-to-action link">
              <input value={form.ctaUrl} onChange={(e) => set("ctaUrl", e.target.value)} className={authFieldClass} placeholder="https://discord.gg/…" />
            </Field>
          </div>
        </Section>

        {/* Links */}
        <Section title="Links">
          <p className="-mt-2 text-[0.82rem] text-ink-faint">
            These become your link-tree — the buttons clients tap on your storefront.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {LINK_FIELDS.map((f) => (
              <Field key={f.key} label={f.label}>
                <input value={form.links[f.key] ?? ""} onChange={(e) => setLink(f.key, e.target.value)} className={authFieldClass} placeholder={f.placeholder} />
              </Field>
            ))}
          </div>
        </Section>

        <Section title="Storefront builder">
          <p className="-mt-2 text-[0.82rem] leading-relaxed text-ink-faint">
            Your storefront is now a full multi-page mini-website — pages, building blocks, custom
            HTML, the lot. It has its own builder in the studio.
          </p>
          <a
            href="/studio/storefront"
            className="inline-flex items-center gap-1.5 self-start rounded-full border border-grove-700/60 bg-grove-800/25 px-4 py-2 text-[0.85rem] font-semibold text-grove-200 transition-colors hover:border-grove-500 hover:text-lime"
          >
            Open the storefront builder →
          </a>
        </Section>

        {error && <p className="text-[0.85rem] text-danger">{error}</p>}

        <div className="flex items-center gap-4">
          <Button type="submit" size="md" className="rounded-full" disabled={busy}>
            {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : "Save changes"}
          </Button>
          {saved && (
            <span className="inline-flex items-center gap-1.5 text-[0.85rem] text-grove-300">
              <Check size={15} aria-hidden />
              Saved
            </span>
          )}
        </div>
      </form>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4 rounded-2xl border border-line bg-surface/40 p-5">
      <legend className="px-2 font-display text-[0.95rem] font-bold text-ink">{title}</legend>
      {children}
    </fieldset>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[0.82rem] font-medium text-ink-muted">{label}</span>
      {children}
      {hint && <span className="text-[0.76rem] text-ink-faint">{hint}</span>}
    </label>
  );
}
