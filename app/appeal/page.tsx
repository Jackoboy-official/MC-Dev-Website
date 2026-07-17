import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/site/Prose";
import { ContactForm } from "@/components/site/ContactForm";

export const metadata: Metadata = {
  title: "Appeal a decision",
  description: "Appeal an account ban or suspension on MC Dev Store. A moderator will review it.",
  robots: { index: false },
};

export default function AppealPage() {
  return (
    <Container className="py-10 md:py-14">
      <div className="mx-auto max-w-[68ch]">
        <PageHeader
          meta="Appeals"
          title="Appeal a decision"
          intro="If your account was banned or suspended and you think it was a mistake, tell us what happened. A moderator will review your appeal and respond by email."
        />
        <ContactForm kind="appeal" defaultSubject="Account appeal" />
      </div>
    </Container>
  );
}
