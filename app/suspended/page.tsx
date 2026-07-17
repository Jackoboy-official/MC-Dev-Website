import type { Metadata } from "next";
import { Clock } from "lucide-react";
import { StatusScreen } from "@/components/site/StatusScreen";

export const metadata: Metadata = {
  title: "Account suspended",
  robots: { index: false },
};

export default function SuspendedPage() {
  return (
    <StatusScreen
      icon={Clock}
      code="Account suspended"
      title="Your account is temporarily suspended"
      body="Access is paused for now. Suspensions lift automatically when they expire. If you think this is a mistake, you can appeal for a review."
      actions={[
        { label: "Appeal this decision", href: "/appeal" },
        { label: "Read our terms", href: "/terms", variant: "outline" },
      ]}
    />
  );
}
