/**
 * Firebase Web (client) configuration for project `mc-dev-6f0f2`.
 *
 * These values are NOT secret — Firebase web config keys are shipped to every
 * browser and their security is enforced by Firestore/Storage rules and App
 * Check, not by hiding the config. They are baked as defaults (matching the
 * legacy site) so builds and CI work without extra env wiring, and can still be
 * overridden per-environment via `NEXT_PUBLIC_FIREBASE_*`.
 */
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "AIzaSyAr02CI4xCxf9TKoYStQhKn9LbeqrfmK-8",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "mc-dev-6f0f2.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "mc-dev-6f0f2",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "mc-dev-6f0f2.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "447193776468",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "1:447193776468:web:5edae07059a77279ffc8c1",
} as const;

/** The Firestore project id — used by edge REST reads and the Admin SDK. */
export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
