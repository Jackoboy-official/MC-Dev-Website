import type { Metadata } from "next";
import { Ban } from "lucide-react";
import { StatusScreen } from "@/components/site/StatusScreen";

export const metadata: Metadata = {
  title: "Account suspended",
  robots: { index: false },
};

export default function BannedPage() {
  return (
    <StatusScreen
      icon={Ban}
      code="Account banned"
      title="Your account has been banned"
      body="This account has been banned for violating our terms. If you believe this was a mistake, you can appeal and a moderator will review it."
      actions={[
        { label: "Appeal this decision", href: "/appeal" },
        { label: "Read our terms", href: "/terms", variant: "outline" },
      ]}
    />
  );
}
