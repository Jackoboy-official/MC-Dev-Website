import "server-only";
import { adminDb } from "@/lib/firebase/admin";

/** Best-effort lookup of a user's email by uid (from their profile doc). */
export async function emailForUid(uid?: string): Promise<string | null> {
  if (!uid) return null;
  try {
    const snap = await adminDb().collection("users").doc(uid).get();
    return (snap.data()?.email as string) ?? null;
  } catch {
    return null;
  }
}

/**
 * Minimal transactional email via Resend's REST API (no SDK dependency; works
 * on Node and Workers). No-ops silently when RESEND_API_KEY isn't configured,
 * so money flows never break on a missing email setup.
 */
export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
}): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key || !opts.to) return;
  const from = process.env.EMAIL_FROM || "MC Dev <onboarding@resend.dev>";
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to: opts.to, subject: opts.subject, html: opts.html }),
    });
  } catch {
    /* email is best-effort — never block the caller */
  }
}

/** Wrapper: brand-consistent shell around body HTML. */
function shell(heading: string, bodyHtml: string, cta?: { label: string; href: string }): string {
  const button = cta
    ? `<a href="${cta.href}" style="display:inline-block;margin-top:8px;background:#1A8049;color:#fff;text-decoration:none;padding:10px 18px;border-radius:9999px;font-weight:600">${cta.label}</a>`
    : "";
  return `<div style="font-family:sans-serif;max-width:520px;margin:0 auto">
    <h1 style="color:#1A8049;font-size:20px">${heading}</h1>
    ${bodyHtml}
    ${button}
    <p style="color:#999;font-size:12px;margin-top:24px">MC Dev Store · the zero-fee Minecraft marketplace</p>
  </div>`;
}

/** A creator's listing was approved (now live) or rejected. */
export function moderationDecisionHtml(listingName: string, approved: boolean, reason?: string): string {
  if (approved) {
    return shell(
      "Your listing is live 🎉",
      `<p style="color:#555"><strong>${listingName}</strong> passed review and is now on the marketplace for buyers to find.</p>`,
      { label: "View it in your studio", href: "https://mcdev.store/studio/listings" },
    );
  }
  return shell(
    "About your listing",
    `<p style="color:#555"><strong>${listingName}</strong> wasn't approved for the marketplace.${
      reason ? ` <br/><br/>Reason: ${reason}` : ""
    }<br/><br/>You can update it and resubmit from your studio.</p>`,
    { label: "Open your studio", href: "https://mcdev.store/studio/listings" },
  );
}

/** A creator was granted a verification tier. */
export function verificationGrantedHtml(tier: string): string {
  const label = tier.charAt(0).toUpperCase() + tier.slice(1);
  return shell(
    `You're now ${label} verified`,
    `<p style="color:#555">Your account earned the <strong>${label}</strong> trust tier. The badge now shows on your storefront and listings — a signal buyers can rely on.</p>`,
    { label: "See your storefront", href: "https://mcdev.store/account" },
  );
}

/** Simple branded order-receipt HTML. */
export function orderReceiptHtml(items: { name: string; price?: number }[], total: number): string {
  const rows = items
    .map(
      (i) =>
        `<tr><td style="padding:6px 0;color:#333">${i.name}</td><td style="padding:6px 0;text-align:right;color:#333">${
          i.price ? `$${i.price}` : "Free"
        }</td></tr>`,
    )
    .join("");
  return `<div style="font-family:sans-serif;max-width:520px;margin:0 auto">
    <h1 style="color:#1A8049">Thanks for your order</h1>
    <p style="color:#555">Your purchase is confirmed and ready in your library.</p>
    <table style="width:100%;border-collapse:collapse;margin:16px 0">${rows}
      <tr><td style="padding-top:12px;border-top:1px solid #eee;font-weight:bold">Total</td>
      <td style="padding-top:12px;border-top:1px solid #eee;text-align:right;font-weight:bold">$${total}</td></tr>
    </table>
    <a href="https://mcdev.store/account/library" style="color:#1A8049">Go to your library →</a>
  </div>`;
}
