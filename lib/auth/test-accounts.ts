/**
 * Test accounts that skip email verification (no real inbox behind them).
 * Dev/QA convenience only — keep this list tiny and obviously fake.
 */
const TEST_EMAILS = new Set(["mcdevtestaccount-g6jq@outlook.com"]);

export function isTestAccount(email?: string | null): boolean {
  return Boolean(email && TEST_EMAILS.has(email.toLowerCase()));
}
