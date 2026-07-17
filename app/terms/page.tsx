import type { Metadata } from "next";
import { Prose, PageHeader, ProseSection } from "@/components/site/Prose";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms that govern using MC Dev Store as a buyer or a creator.",
};

export default function TermsPage() {
  return (
    <Prose>
      <PageHeader
        meta="Legal"
        title="Terms of Service"
        intro="These terms govern your use of MC Dev Store. By using the platform you agree to them. We keep them plain — no traps."
      />

      <ProseSection heading="Who can use MC Dev">
        <p>
          You must be able to form a binding contract to use MC Dev. Accounts are personal to you;
          you&apos;re responsible for activity under your account and for keeping your credentials
          safe.
        </p>
      </ProseSection>

      <ProseSection heading="Selling on MC Dev">
        <p>
          Creators keep <strong>100% of every sale</strong> — MC Dev never takes a commission. You
          may only list work you have the rights to sell, that is safe, and that accurately
          describes what a buyer receives. Listings are reviewed before going live and may be
          removed if they break these terms.
        </p>
      </ProseSection>

      <ProseSection heading="Buying on MC Dev">
        <p>
          When you buy, you get a license to use the work under the terms the creator set on the
          listing. Digital goods are generally non-refundable once delivered, except where required
          by law or where the work is materially not as described.
        </p>
      </ProseSection>

      <ProseSection heading="Prohibited content and conduct">
        <p>
          No malware, stolen work, misleading listings, or attempts to bypass fees, verification, or
          moderation. Abuse of buyers, creators, or the platform can result in suspension or a ban.
        </p>
      </ProseSection>

      <ProseSection heading="Enforcement and appeals">
        <p>
          We may suspend or ban accounts that violate these terms. If you believe a decision was
          made in error, you can <a href="/appeal">appeal</a> and a moderator will review it.
        </p>
      </ProseSection>

      <ProseSection heading="Changes">
        <p>
          We may update these terms as the platform evolves. Material changes will be announced, and
          continued use after a change means you accept the updated terms.
        </p>
      </ProseSection>
    </Prose>
  );
}
