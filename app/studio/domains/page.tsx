import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { adminDb } from "@/lib/firebase/admin";
import { subscriptionTier } from "@/lib/data/types";
import { getCreatorDomains, getTeam } from "@/lib/data/perks";
import { DomainTeamManager } from "@/components/studio/DomainTeamManager";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function DomainsPage() {
  const jar = await cookies();
  const token = await verifyFirebaseIdToken(jar.get("__session")?.value);
  if (!token) redirect("/signin?next=/studio/domains");

  const userSnap = await adminDb().collection("users").doc(token.uid).get();
  const user = userSnap.data() || {};
  const tier = subscriptionTier(user as never);
  const handle = (user.username as string) || "";
  const [domains, team] = await Promise.all([getCreatorDomains(token.uid), getTeam(token.uid)]);

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
        Domain &amp; team
      </h1>
      <p className="mt-2 text-[0.98rem] text-ink-muted">
        Your storefront's address and, on Pro Max, the people who help you run it.
      </p>
      <DomainTeamManager tier={tier} handle={handle} domains={domains} team={team} />
    </div>
  );
}
