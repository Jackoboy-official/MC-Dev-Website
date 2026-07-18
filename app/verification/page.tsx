import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/site/Prose";
import { TierBadge, type Tier } from "@/components/ui/Badge";
import { VerificationApply } from "@/components/site/VerificationApply";

export const metadata: Metadata = {
  title: "Verification",
  description: "How MC Dev's three earned trust tiers work — Trusted, Proven, and Expert. Never purchasable.",
};

const TIERS: { tier: Tier; title: string; body: string; how: string }[] = [
  {
    tier: "trusted",
    title: "Trusted",
    body: "A verified identity and a clean early track record. The baseline signal that a creator is real and accountable.",
    how: "Verify your account and publish work that stays in good standing.",
  },
  {
    tier: "proven",
    title: "Proven",
    body: "A consistent history of delivering — real sales, honest listings, and satisfied buyers over time.",
    how: "Build a sustained record of clean, well-reviewed sales.",
  },
  {
    tier: "expert",
    title: "Expert",
    body: "The highest tier — a standout reputation for quality and reliability, recognized across the platform.",
    how: "Earn it through a long, excellent track record. It can't be bought.",
  },
];

export default function VerificationPage() {
  return (
    <Container className="py-10 md:py-14">
      <div className="mx-auto max-w-[68ch]">
        <PageHeader
          meta="Trust & safety"
          title="Trust you can check"
          intro="Verification on MC Dev is earned, never purchased. Three tiers show a creator's real track record — each paired with an icon and a name, so it's never color alone."
        />

        <div className="flex flex-col gap-4">
          {TIERS.map((t) => (
            <div key={t.tier} className="rounded-3xl border border-line bg-surface p-6">
              <TierBadge tier={t.tier} />
              <h2 className="mt-4 font-display text-xl font-bold text-ink">{t.title}</h2>
              <p className="mt-2 text-[0.98rem] leading-relaxed text-ink-muted">{t.body}</p>
              <p className="mt-3 text-[0.88rem] text-ink-faint">
                <span className="font-semibold text-ink-muted">How to earn it:</span> {t.how}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-8 text-[0.9rem] leading-relaxed text-ink-faint">
          Tiers can be reviewed or revoked if a creator&apos;s standing changes. This keeps every
          badge meaningful — a signal buyers can rely on, not a sticker anyone can buy.
        </p>

        <VerificationApply />
      </div>
    </Container>
  );
}
