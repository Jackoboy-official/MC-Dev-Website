import type { Metadata } from "next";
import { Check, Minus } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "0% sale fees on every plan, forever. Start free and keep 100% of every sale. Upgrade for scale, brand, and automation — never for basic dignity.",
};

type TierKey = "free" | "pro" | "promax";

const TIERS: {
  key: TierKey;
  name: string;
  price: string;
  cadence: string;
  tagline: string;
  cta: string;
  href: string;
  featured?: boolean;
  highlights: string[];
}[] = [
  {
    key: "free",
    name: "Free",
    price: "$0",
    cadence: "forever",
    tagline: "A complete business, not a trial.",
    cta: "Start free",
    href: "/signup",
    highlights: [
      "0% sale fee",
      "Unlimited listings",
      "Storefront at /@you",
      "Themes, accent, banner, bio",
      "Basic 30-day analytics",
    ],
  },
  {
    key: "pro",
    name: "Pro",
    price: "$9",
    cadence: "per month",
    tagline: "Brand and grow when you're scaling.",
    cta: "Start with Pro",
    href: "/signup?plan=pro",
    featured: true,
    highlights: [
      "Everything in Free",
      "your-name.mcdev.store subdomain",
      "Full storefront builder + custom fonts",
      "Ad-free · badge removable",
      "Advanced analytics · discount codes",
      "Monthly promotion credits",
    ],
  },
  {
    key: "promax",
    name: "Pro Max",
    price: "$24",
    cadence: "per month",
    tagline: "Your own domain, your own brand.",
    cta: "Go Pro Max",
    href: "/signup?plan=promax",
    highlights: [
      "Everything in Pro",
      "Custom domain",
      "Custom CSS · near white-label",
      "Team seats · API access",
      "Larger credit allotment",
    ],
  },
];

const MATRIX: { label: string; values: [string | boolean, string | boolean, string | boolean] }[] =
  [
    { label: "Platform sale fee", values: ["0%", "0%", "0%"] },
    { label: "Listings", values: ["Unlimited", "Unlimited", "Unlimited"] },
    { label: "Storefront URL", values: ["/@you", "+ subdomain", "+ custom domain"] },
    {
      label: "Customization",
      values: ["Themes + accent", "Full builder", "Custom CSS / white-label"],
    },
    { label: "“Made with MC Dev” badge", values: ["Shown", "Removable", "Removed"] },
    { label: "Ads on your storefront", values: ["House ads", "Ad-free", "Ad-free"] },
    { label: "Analytics", values: ["Basic (30 day)", "Advanced", "Advanced + export/API"] },
    { label: "Promotion credits", values: ["À la carte", "Monthly included", "Larger allotment"] },
    { label: "Discount codes", values: [false, true, true] },
    { label: "Subscriber toolkit", values: [false, true, true] },
    { label: "Team seats", values: [false, false, true] },
    { label: "API access", values: [false, false, true] },
    { label: "Support", values: ["Community", "Priority", "Priority +"] },
  ];

function Cell({ value }: { value: string | boolean }) {
  if (value === true)
    return <Check size={17} className="mx-auto text-grove-400" aria-label="Included" />;
  if (value === false)
    return <Minus size={16} className="mx-auto text-ink-faint" aria-label="Not included" />;
  return <span className="text-[0.85rem] text-ink">{value}</span>;
}

export default function PricingPage() {
  return (
    <Container className="py-12 md:py-16">
      {/* Header */}
      <header className="mx-auto max-w-2xl text-center">
        <h1 className="font-display text-[clamp(2.4rem,5vw,3.6rem)] font-extrabold leading-[1.05] tracking-[-0.03em] text-ink">
          0% fees. <span className="text-lime">For real.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-[1.05rem] leading-relaxed text-ink-muted">
          Every plan takes zero commission on your sales — always. Start free and keep 100% of
          every cent. Paid plans unlock scale, brand, and automation, never basic dignity.
        </p>
      </header>

      {/* Tier cards */}
      <div className="mx-auto mt-12 grid max-w-5xl grid-cols-1 gap-5 md:grid-cols-3">
        {TIERS.map((tier) => (
          <div
            key={tier.key}
            className={cn(
              "relative flex flex-col rounded-3xl border p-7",
              tier.featured
                ? "border-grove-500 bg-grove-800/20"
                : "border-line bg-surface",
            )}
          >
            {tier.featured && (
              <span className="absolute -top-3 left-7 rounded-full bg-grove-500 px-3 py-1 font-mono text-[0.62rem] font-bold uppercase tracking-[0.08em] text-white">
                Most popular
              </span>
            )}
            <h2 className="font-display text-lg font-bold text-ink">{tier.name}</h2>
            <p className="mt-1 text-[0.85rem] text-ink-muted">{tier.tagline}</p>
            <div className="mt-5 flex items-baseline gap-1.5">
              <span className="font-display text-4xl font-extrabold tracking-tight text-ink">
                {tier.price}
              </span>
              <span className="text-[0.85rem] text-ink-faint">{tier.cadence}</span>
            </div>
            <Button
              href={tier.href}
              variant={tier.featured ? "primary" : "outline"}
              size="md"
              className="mt-6 w-full rounded-full"
            >
              {tier.cta}
            </Button>
            <ul className="mt-7 flex flex-col gap-3">
              {tier.highlights.map((h) => (
                <li key={h} className="flex items-start gap-2.5 text-[0.88rem] text-ink-muted">
                  <Check size={16} className="mt-0.5 shrink-0 text-grove-400" aria-hidden />
                  {h}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Comparison matrix */}
      <section className="mx-auto mt-16 max-w-4xl">
        <h2 className="mb-6 text-center font-display text-2xl font-extrabold tracking-tight text-ink">
          Compare every plan
        </h2>
        <div className="overflow-x-auto rounded-3xl border border-line">
          <table className="w-full min-w-[560px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line">
                <th className="p-4 text-[0.8rem] font-medium text-ink-muted">Feature</th>
                {TIERS.map((t) => (
                  <th key={t.key} className="p-4 text-center font-display text-[0.95rem] font-bold text-ink">
                    {t.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MATRIX.map((row, i) => (
                <tr
                  key={row.label}
                  className={cn("border-b border-line last:border-0", i % 2 === 1 && "bg-surface/40")}
                >
                  <td className="p-4 text-[0.85rem] text-ink-muted">{row.label}</td>
                  {row.values.map((v, j) => (
                    <td key={j} className="p-4 text-center">
                      <Cell value={v} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-6 text-center text-[0.85rem] text-ink-faint">
          Search ranking is always relevance and quality first. Promotion is labeled and never
          silently outranks better work — that&apos;s the trust the whole platform runs on.
        </p>
      </section>
    </Container>
  );
}
