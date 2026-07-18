import type { Metadata } from "next";
import { SignupFlow, type SignupIntent } from "@/components/auth/SignupFlow";

export const metadata: Metadata = {
  title: "Create your account",
  description: "Join MC Dev Store — sell your Minecraft work and keep 100% of every sale.",
  robots: { index: false },
};

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ intent?: string }>;
}) {
  const { intent } = await searchParams;
  const initial: SignupIntent | undefined =
    intent === "sell" || intent === "buy" ? intent : undefined;

  return <SignupFlow initialIntent={initial} />;
}
