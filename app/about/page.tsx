import type { Metadata } from "next";
import { Prose, PageHeader, ProseSection } from "@/components/site/Prose";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "About",
  description: "Why MC Dev Store exists: a zero-fee marketplace where Minecraft creators keep every cent.",
};

export default function AboutPage() {
  return (
    <Prose>
      <PageHeader
        meta="About"
        title="The marketplace that takes 0%"
        intro="MC Dev exists so Minecraft creators can build real businesses without being nickel-and-dimed on every sale."
      />

      <ProseSection heading="Why we're here">
        <p>
          Minecraft development is a real craft, and the people who do it deserve to keep what they
          earn. Most marketplaces take a cut of every sale. We don&apos;t — and we never will. MC Dev
          charges <strong>0% on sales, forever</strong>, and earns instead from optional
          subscriptions, promotion credits, and an in-house ad engine.
        </p>
      </ProseSection>

      <ProseSection heading="What we believe">
        <p>
          Free should be a complete business, not a trial. Trust should be earned and shown with
          real signals, not claimed with fake badges. And every storefront should feel like the
          creator&apos;s own — customizable, on their own domain, with our branding out of the way.
        </p>
      </ProseSection>

      <ProseSection heading="Where we are">
        <p>
          We&apos;re pre-launch, building in the open with a group of founding creators. There are no
          fake reviews, counts, or logos anywhere on this site — when you see data here, it&apos;s
          real.
        </p>
      </ProseSection>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button href="/signup?intent=sell" size="md" className="rounded-full">
          Start selling
        </Button>
        <Button href="/browse" variant="outline" size="md" className="rounded-full">
          Browse the marketplace
        </Button>
      </div>
    </Prose>
  );
}
