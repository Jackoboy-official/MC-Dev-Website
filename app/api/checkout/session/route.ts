import { NextResponse, type NextRequest } from "next/server";
import { getStripe } from "@/lib/stripe/server";

export const runtime = "nodejs";

/** Returns the status of a Checkout Session for the return page. */
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("session_id");
  if (!id) return NextResponse.json({ error: "Missing session_id" }, { status: 400 });
  try {
    const session = await getStripe().checkout.sessions.retrieve(id);
    return NextResponse.json({
      status: session.status,
      paymentStatus: session.payment_status,
      total: (session.amount_total ?? 0) / 100,
    });
  } catch {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }
}
