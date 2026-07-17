import type { Metadata } from "next";
import { Wrench } from "lucide-react";
import { StatusScreen } from "@/components/site/StatusScreen";

export const metadata: Metadata = {
  title: "Down for maintenance",
  robots: { index: false },
};

export default function MaintenancePage() {
  return (
    <StatusScreen
      icon={Wrench}
      code="Maintenance"
      title="We'll be right back"
      body="MC Dev is briefly down for maintenance while we ship an improvement. Thanks for your patience — check back in a few minutes."
    />
  );
}
