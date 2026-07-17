import { Compass } from "lucide-react";
import { StatusScreen } from "@/components/site/StatusScreen";

export default function NotFound() {
  return (
    <StatusScreen
      icon={Compass}
      code="404"
      title="This page wandered off"
      body="The page you're looking for doesn't exist or has moved. Let's get you back to something real."
      actions={[
        { label: "Browse the marketplace", href: "/browse" },
        { label: "Go home", href: "/", variant: "outline" },
      ]}
    />
  );
}
