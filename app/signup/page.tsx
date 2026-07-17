import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignUpForm } from "@/components/auth/SignUpForm";

export const metadata: Metadata = {
  title: "Create your account",
  description: "Join MC Dev Store — sell your Minecraft work and keep 100% of every sale.",
  robots: { index: false },
};

export default function SignUpPage() {
  return (
    <AuthShell
      title="Create your account"
      subtitle="Set up a free storefront in minutes. Keep 100% of every sale."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/signin" className="font-semibold text-grove-300 hover:text-lime">
            Sign in
          </Link>
        </>
      }
    >
      <SignUpForm />
    </AuthShell>
  );
}
