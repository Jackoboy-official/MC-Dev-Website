import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { OnboardingForm } from "@/components/auth/OnboardingForm";

export const metadata: Metadata = {
  title: "Finish setting up",
  robots: { index: false },
};

export default function OnboardingPage() {
  return (
    <AuthShell
      title="Welcome to MC Dev"
      subtitle="One quick step — claim your handle and you're in."
    >
      <OnboardingForm />
    </AuthShell>
  );
}
