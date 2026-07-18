import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { getCreatorCodes } from "@/lib/data/discounts";
import { DiscountManager } from "@/components/studio/DiscountManager";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function DiscountsPage() {
  const jar = await cookies();
  const token = await verifyFirebaseIdToken(jar.get("__session")?.value);
  if (!token) redirect("/signin?next=/studio/discounts");
  const codes = await getCreatorCodes(token.uid);

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
        Discount codes
      </h1>
      <p className="mt-2 text-[0.98rem] text-ink-muted">
        Create codes buyers apply at checkout on your listings. You still keep 100% of the discounted price.
      </p>
      <DiscountManager initial={codes} />
    </div>
  );
}
