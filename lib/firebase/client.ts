"use client";

/**
 * Firebase Web SDK singletons for live app surfaces (auth-gated dashboards,
 * the storefront builder, real-time messaging). Public SSR/ISR reads that must
 * run on the Cloudflare edge use `lib/firebase/edge.ts` instead — the full Web
 * SDK is client-only.
 */
import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";
import { firebaseConfig } from "./config";

function app(): FirebaseApp {
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

let _auth: Auth | undefined;
let _db: Firestore | undefined;
let _storage: FirebaseStorage | undefined;

export function auth(): Auth {
  return (_auth ??= getAuth(app()));
}

export function db(): Firestore {
  return (_db ??= getFirestore(app()));
}

export function storage(): FirebaseStorage {
  return (_storage ??= getStorage(app()));
}
