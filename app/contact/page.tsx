import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/site/Prose";
import { ContactForm } from "@/components/site/ContactForm";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with the MC Dev Store team — support, partnerships, press, or reports.",
};

export default function ContactPage() {
  return (
    <Container className="py-10 md:py-14">
      <div className="mx-auto max-w-[68ch]">
        <PageHeader
          meta="Contact"
          title="Get in touch"
          intro="Questions, feedback, partnerships, or a report — send it here and a real person will read it."
        />
        <ContactForm />
      </div>
    </Container>
  );
}
