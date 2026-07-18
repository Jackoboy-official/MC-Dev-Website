"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Globe, Trash2, Check, Copy, Users, Lock } from "lucide-react";
import type { SubscriptionTier } from "@/lib/data/types";
import type { CustomDomain, TeamMember } from "@/lib/data/perks";
import { cn } from "@/lib/utils/cn";

export function DomainTeamManager({
  tier,
  handle,
  domains,
  team,
}: {
  tier: SubscriptionTier;
  handle: string;
  domains: CustomDomain[];
  team: TeamMember[];
}) {
  const router = useRouter();
  const isPaid = tier !== "free";
  const isMax = tier === "promax";
  const [host, setHost] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const subdomain = handle ? `${handle}.mcdev.store` : "";

  async function domainCall(payload: Record<string, unknown>, key: string) {
    setBusy(key);
    setError(null);
    try {
      const res = await fetch("/api/domains", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setHost("");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  async function teamCall(payload: Record<string, unknown>, key: string) {
    setBusy(key);
    setError(null);
    try {
      const res = await fetch("/api/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setEmail("");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mt-6 flex flex-col gap-6">
      {error && <p className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-2.5 text-[0.85rem] text-danger">{error}</p>}

      {/* Free subdomain (automatic) */}
      <section className="rounded-2xl border border-line bg-surface p-5">
        <h2 className="font-display text-[0.95rem] font-bold text-ink">Your subdomain</h2>
        <p className="mt-1 text-[0.82rem] text-ink-muted">Every creator gets a clean storefront address.</p>
        <div className="mt-3 flex items-center gap-2">
          <code className="flex-1 rounded-lg border border-line bg-bg px-3 py-2 font-mono text-[0.85rem] text-grove-200">
            {subdomain || "claim a handle first"}
          </code>
          {subdomain && (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(`https://${subdomain}`);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="grid h-9 w-9 place-items-center rounded-lg border border-line text-ink-muted hover:text-ink"
              aria-label="Copy"
            >
              {copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
            </button>
          )}
        </div>
      </section>

      {/* Custom domain (Pro) */}
      <section className="rounded-2xl border border-line bg-surface p-5">
        <div className="flex items-center gap-2">
          <Globe size={17} className="text-grove-300" aria-hidden />
          <h2 className="font-display text-[0.95rem] font-bold text-ink">Custom domain</h2>
          {!isPaid && <Badge>Pro</Badge>}
        </div>
        {!isPaid ? (
          <Upsell text="Connect your own domain like shop.yoursite.com." href="/account/billing" />
        ) : (
          <>
            <div className="mt-3 flex gap-2">
              <input value={host} onChange={(e) => setHost(e.target.value)} placeholder="shop.yoursite.com" className={field} />
              <button type="button" disabled={!host || busy === "add"} onClick={() => domainCall({ action: "add", host }, "add")} className={btn}>
                {busy === "add" ? <Loader2 size={14} className="animate-spin" aria-hidden /> : "Add"}
              </button>
            </div>
            <ul className="mt-3 flex flex-col gap-2">
              {domains.map((d) => (
                <li key={d.host} className="rounded-xl border border-line bg-bg/50 p-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[0.85rem] text-ink">{d.host}</span>
                    <span className={cn(
                      "rounded-md border px-2 py-0.5 font-mono text-[0.6rem] font-bold uppercase",
                      d.status === "verified" ? "border-grove-400/50 bg-grove-500/15 text-grove-200" : "border-warning/50 bg-warning/10 text-warning",
                    )}>
                      {d.status}
                    </span>
                    <div className="ml-auto flex gap-1.5">
                      {d.status !== "verified" && (
                        <button type="button" onClick={() => domainCall({ action: "verify", host: d.host }, d.host)} disabled={busy === d.host} className="rounded-lg border border-line-strong px-2.5 py-1 text-[0.74rem] font-semibold text-ink-muted hover:text-ink">
                          {busy === d.host ? <Loader2 size={12} className="animate-spin" aria-hidden /> : "Verify"}
                        </button>
                      )}
                      <button type="button" onClick={() => domainCall({ action: "remove", host: d.host }, `rm_${d.host}`)} aria-label="Remove" className="grid h-7 w-7 place-items-center rounded-lg border border-line text-ink-faint hover:text-danger">
                        <Trash2 size={13} aria-hidden />
                      </button>
                    </div>
                  </div>
                  {d.status !== "verified" && (
                    <p className="mt-2 text-[0.74rem] leading-relaxed text-ink-faint">
                      Add a <span className="font-mono text-ink-muted">CNAME</span> from{" "}
                      <span className="font-mono text-ink-muted">{d.host}</span> → <span className="font-mono text-ink-muted">cname.mcdev.store</span>, and a{" "}
                      <span className="font-mono text-ink-muted">TXT</span> record at{" "}
                      <span className="font-mono text-ink-muted">_mcdev.{d.host}</span> = <span className="font-mono text-ink-muted">{d.verifyToken}</span>, then hit Verify.
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {/* Team seats (Pro Max) */}
      <section className="rounded-2xl border border-line bg-surface p-5">
        <div className="flex items-center gap-2">
          <Users size={17} className="text-grove-300" aria-hidden />
          <h2 className="font-display text-[0.95rem] font-bold text-ink">Team</h2>
          {!isMax && <Badge>Pro Max</Badge>}
        </div>
        {!isMax ? (
          <Upsell text="Add up to 5 teammates to help run your storefront." href="/account/billing" />
        ) : (
          <>
            <div className="mt-3 flex gap-2">
              <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="teammate@email.com" className={field} />
              <button type="button" disabled={!email || busy === "addm"} onClick={() => teamCall({ action: "add", email }, "addm")} className={btn}>
                {busy === "addm" ? <Loader2 size={14} className="animate-spin" aria-hidden /> : "Invite"}
              </button>
            </div>
            <ul className="mt-3 flex flex-col gap-2">
              {team.map((m) => (
                <li key={m.email} className="flex items-center gap-2 rounded-xl border border-line bg-bg/50 px-3 py-2">
                  <span className="text-[0.85rem] text-ink">{m.email}</span>
                  <button type="button" onClick={() => teamCall({ action: "remove", email: m.email }, `rm_${m.email}`)} aria-label="Remove" className="ml-auto grid h-7 w-7 place-items-center rounded-lg border border-line text-ink-faint hover:text-danger">
                    <Trash2 size={13} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[0.72rem] text-ink-faint">
              Invited members are recorded on your account. Delegated sign-in access is coming soon.
            </p>
          </>
        )}
      </section>
    </div>
  );
}

const field = "flex-1 rounded-xl border border-line bg-bg px-3 py-2 text-[0.85rem] text-ink placeholder:text-ink-faint focus:border-grove-500 focus:outline-none";
const btn = "inline-flex items-center gap-1.5 rounded-xl bg-grove-500 px-4 py-2 text-[0.82rem] font-bold text-white hover:bg-grove-400 disabled:opacity-50";

function Badge({ children }: { children: React.ReactNode }) {
  return <span className="rounded-md border border-lime/40 bg-lime/10 px-2 py-0.5 font-mono text-[0.6rem] font-bold uppercase text-lime">{children}</span>;
}

function Upsell({ text, href }: { text: string; href: string }) {
  return (
    <div className="mt-3 flex items-center gap-3 rounded-xl border border-dashed border-line px-4 py-3">
      <Lock size={15} className="shrink-0 text-ink-faint" aria-hidden />
      <p className="text-[0.82rem] text-ink-muted">{text}</p>
      <Link href={href} className="ml-auto shrink-0 text-[0.8rem] font-semibold text-grove-300 hover:text-lime">Upgrade →</Link>
    </div>
  );
}
