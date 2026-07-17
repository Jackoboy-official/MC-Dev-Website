import "server-only";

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
