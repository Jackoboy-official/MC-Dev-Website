/**
 * Edge-safe verification of Firebase ID tokens using `jose`.
 *
 * Firebase ID tokens are RS256 JWTs signed by Google's `securetoken` service.
 * The public signing keys are published as x509 certs keyed by `kid`; we fetch
 * them, import the matching cert, and verify signature + issuer + audience.
 * Runs in the Cloudflare edge runtime (no Admin SDK).
 *
 * NOTE: this verifies Firebase **ID tokens**. If Phase 2 auth adopts Firebase
 * session cookies instead, they verify against a different key set
 * (identitytoolkit publicKeys) — swap `CERT_URL`/issuer accordingly then.
 */
import { importX509, jwtVerify, decodeProtectedHeader } from "jose";
import { FIREBASE_PROJECT_ID } from "./config";

const CERT_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
const ISSUER = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;

interface CertCache {
  certs: Record<string, string>;
  expiresAt: number;
}
let _cache: CertCache | undefined;

async function getCerts(): Promise<Record<string, string>> {
  if (_cache && _cache.expiresAt > Date.now()) return _cache.certs;
  const res = await fetch(CERT_URL);
  if (!res.ok) throw new Error(`Failed to fetch Firebase certs: ${res.status}`);
  const certs = (await res.json()) as Record<string, string>;
  // Honour the endpoint's Cache-Control max-age (default 1h).
  const cc = res.headers.get("cache-control") ?? "";
  const maxAge = Number(/max-age=(\d+)/.exec(cc)?.[1] ?? 3600);
  _cache = { certs, expiresAt: Date.now() + maxAge * 1000 };
  return certs;
}

export interface VerifiedToken {
  uid: string;
  email?: string;
  emailVerified: boolean;
  admin: boolean;
  claims: Record<string, unknown>;
}

/**
 * Verify a Firebase ID token. Returns the decoded identity, or `null` if the
 * token is missing, malformed, expired, or fails signature/claim checks.
 */
export async function verifyFirebaseIdToken(
  token: string | undefined | null,
): Promise<VerifiedToken | null> {
  if (!token) return null;
  try {
    const { kid } = decodeProtectedHeader(token);
    if (!kid) return null;
    const certs = await getCerts();
    const pem = certs[kid];
    if (!pem) return null;

    const key = await importX509(pem, "RS256");
    const { payload } = await jwtVerify(token, key, {
      issuer: ISSUER,
      audience: FIREBASE_PROJECT_ID,
    });

    const uid = (payload.sub ?? payload.user_id) as string | undefined;
    if (!uid) return null;

    return {
      uid,
      email: payload.email as string | undefined,
      emailVerified: payload.email_verified === true,
      admin: payload.admin === true,
      claims: payload as Record<string, unknown>,
    };
  } catch {
    return null;
  }
}
