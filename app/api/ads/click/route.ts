import { NextResponse, type NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";

export const runtime = "nodejs";

/**
 * Click redirect for a promoted card. Records the click, then 302s to the
 * listing's public page. Going through here (rather than linking the listing
 * directly) is what lets the Ad Engine count clicks for advertiser analytics.
 */
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("c");
  const home = new URL("/", req.nextUrl.origin);
  if (!id) return NextResponse.redirect(home);

  try {
    const ref = adminDb().collection("ad_campaigns").doc(id);
    const snap = await ref.get();
    if (!snap.exists) return NextResponse.redirect(home);
    const d = snap.data()!;
    ref.update({ clicks: FieldValue.increment(1) }).catch(() => {});
    const dest = new URL(`/l/${d.listingType}/${d.listingId}`, req.nextUrl.origin);
    return NextResponse.redirect(dest);
  } catch {
    return NextResponse.redirect(home);
  }
}
