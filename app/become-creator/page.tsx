import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { edgeGetDoc } from "@/lib/firebase/edge";
import type { UserDoc } from "@/lib/data/types";
import { AuthShell } from "@/components/auth/AuthShell";
import { BecomeCreator } from "@/components/auth/BecomeCreator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Become a creator",
  description: "Open your MC Dev studio — sell plugins, mods, models, and services with 0% fees.",
  robots: { index: false },
};

export default async function BecomeCreatorPage() {
  const jar = await cookies();
  const token = await verifyFirebaseIdToken(jar.get("__session")?.value);
  if (!token) redirect("/signin?next=/become-creator");

  const user = await edgeGetDoc<UserDoc>(`users/${token.uid}`, { revalidate: 0 }).catch(() => null);
  if (user?.isCreator === true) redirect("/studio");

  return (
    <AuthShell
      title="Open your creator studio"
      subtitle="Two quick checks and you're selling. Your storefront, your prices, your money — we never take a cut."
    >
      <BecomeCreator />
    </AuthShell>
  );
}
