import type { Metadata } from "next";
import { Prose, PageHeader, ProseSection } from "@/components/site/Prose";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What data MC Dev Store collects, why, and the choices you have.",
};

export default function PrivacyPage() {
  return (
    <Prose>
      <PageHeader
        meta="Legal"
        title="Privacy Policy"
        intro="What we collect, why we collect it, and the control you have. We don't sell your data, and there are no third-party ad trackers."
      />

      <ProseSection heading="What we collect">
        <p>
          Account details you give us (like your email and profile), the content you create,
          transaction records needed to process orders and payouts, and basic, privacy-safe usage
          analytics. Payments are handled by Stripe — we never see your full card number.
        </p>
      </ProseSection>

      <ProseSection heading="How we use it">
        <p>
          To run your account, process orders and payouts, keep the marketplace safe, and improve
          the product. We use our own analytics — <strong>no third-party ad networks or trackers</strong>.
        </p>
      </ProseSection>

      <ProseSection heading="What we share">
        <p>
          Only what&apos;s needed to run the service: payment processing with Stripe, infrastructure
          providers that store data on our behalf, and anything the law requires. We do not sell
          your personal data.
        </p>
      </ProseSection>

      <ProseSection heading="Your choices">
        <p>
          You can access and update your account information, and request deletion of your account.
          Some records may be retained where required for legal, tax, or fraud-prevention reasons.
        </p>
      </ProseSection>

      <ProseSection heading="Contact">
        <p>
          Questions about privacy? <a href="/contact">Get in touch</a> and we&apos;ll help.
        </p>
      </ProseSection>
    </Prose>
  );
}
