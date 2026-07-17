import "server-only";

/**
 * Firebase Admin SDK — privileged, server-authoritative access (full Node
 * runtime only). Per the rebuild plan, every write that touches money or trust
 * runs through the Admin SDK in a Cloud Function or a Node route handler, never
 * on the edge and never on the client.
 *
 * Credentials come exclusively from the environment; nothing is baked in:
 *   - FIREBASE_SERVICE_ACCOUNT  — the service-account JSON, raw or base64.
 *   - or GOOGLE_APPLICATION_CREDENTIALS / ADC in managed environments.
 *
 * Import this only from Node-runtime server code (`export const runtime =
 * "nodejs"`). It must never be pulled into middleware or edge routes.
 */
import {
  getApps,
  initializeApp,
  cert,
  applicationDefault,
  type App,
} from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getStorage, type Storage } from "firebase-admin/storage";
import { FIREBASE_PROJECT_ID, firebaseConfig } from "./config";

function parseServiceAccount(raw: string): Record<string, unknown> {
  const json = raw.trim().startsWith("{")
    ? raw
    : Buffer.from(raw, "base64").toString("utf8");
  return JSON.parse(json);
}

function credential() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (raw) return cert(parseServiceAccount(raw) as never);
  // Falls back to GOOGLE_APPLICATION_CREDENTIALS / workload identity.
  return applicationDefault();
}

let _app: App | undefined;

function adminApp(): App {
  if (_app) return _app;
  _app =
    getApps()[0] ??
    initializeApp({ credential: credential(), projectId: FIREBASE_PROJECT_ID });
  return _app;
}

export function adminAuth(): Auth {
  return getAuth(adminApp());
}

export function adminDb(): Firestore {
  return getFirestore(adminApp());
}

export function adminStorage(): Storage {
  return getStorage(adminApp());
}

/** The default Storage bucket name for this project. */
export const STORAGE_BUCKET = firebaseConfig.storageBucket;
