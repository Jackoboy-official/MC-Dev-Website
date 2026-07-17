import type { Metadata } from "next";
import { Prose, PageHeader, ProseSection } from "@/components/site/Prose";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "DMCA & Copyright",
  description: "How to report copyright infringement or a policy-violating listing on MC Dev Store.",
};

export default function DmcaPage() {
  return (
    <Prose>
      <PageHeader
        meta="Legal"
        title="DMCA & copyright"
        intro="Stolen work has no place here. If a listing infringes your copyright or breaks our rules, tell us and we'll act."
      />

      <ProseSection heading="Report infringement">
        <p>
          If you own the rights to work that&apos;s being sold without your permission, send us a
          notice with: your contact details, a link to the infringing listing, a description of the
          original work, and a statement that you believe the use is unauthorized.
        </p>
      </ProseSection>

      <ProseSection heading="What happens next">
        <p>
          We review every valid notice, can remove or disable the listing while we investigate, and
          notify the creator. Repeat infringers lose their accounts. Filing a knowingly false claim
          has consequences too.
        </p>
      </ProseSection>

      <ProseSection heading="Counter-notice">
        <p>
          If your listing was removed and you believe that was a mistake, you can respond with a
          counter-notice and we&apos;ll review it fairly.
        </p>
      </ProseSection>

      <div className="mt-8">
        <Button href="/contact" size="md" className="rounded-full">
          File a report
        </Button>
      </div>
    </Prose>
  );
}
