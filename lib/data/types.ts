/**
 * Typed Firestore data model. Fields mirror the existing (legacy) documents so
 * the rebuild reads real data unchanged; additions from the rebuild plan
 * (subscription, storefront, domains…) are layered on with safe optionals.
 *
 * Timestamps read via the edge REST layer come back as `Date`; via the client
 * Web SDK they arrive as Firestore `Timestamp`. Keep these as `unknown`-ish
 * date unions at the boundary and normalise in repositories (Phase 1+).
 */

export type SubscriptionTier = "free" | "pro" | "promax";

export interface Subscription {
  tier: SubscriptionTier;
  status?: "active" | "past_due" | "canceled" | "trialing";
  stripeSubscriptionId?: string;
  currentPeriodEnd?: Date | number | null;
  seats?: number;
}

/** `users/{uid}` — the core account document. */
export interface UserDoc {
  name?: string;
  email?: string;

  // Public profile / storefront fields.
  username?: string;
  usernameLower?: string;
  displayName?: string;
  avatar?: string;
  bio?: string;
  extendedBio?: string;
  links?: Record<string, string>;

  // Roles (legacy: both a `role` string and boolean flags are in use).
  role?: "admin" | "creator" | "buyer" | string;
  isAdmin?: boolean;
  isCreator?: boolean;

  // Moderation state (legacy).
  banned?: boolean;
  banReason?: string;
  suspended?: boolean;
  suspendReason?: string;
  suspendExpiresAt?: Date | number | null;

  emailVerified?: boolean;

  // Payments / payouts.
  stripeAccountId?: string;
  payoutsEnabled?: boolean;
  promotionCredits?: number;

  // Rebuild additions (additive, defaulted).
  subscription?: Subscription;
  storefront?: StorefrontConfig;
  verification?: VerificationInfo;
  /** Purchased extra storefront pages — webhook-written ONLY (not in the
   *  rules' self-update allowlist, so creators can't grant themselves pages). */
  storefrontExtraPages?: number;

  [key: string]: unknown;
}

/** The three earned trust tiers — never purchasable, granted by admins. */
export type VerificationTier = "trusted" | "proven" | "expert";

/** Creator verification, stored on `users.verification` (admin-writable only). */
export interface VerificationInfo {
  tier: VerificationTier;
  grantedAt?: Date | number | null;
  grantedBy?: string;
}

/** The creator's current verification tier, or null if unverified. */
export function verificationTier(u: Pick<UserDoc, "verification">): VerificationTier | null {
  return u.verification?.tier ?? null;
}

/**
 * Creator storefront customization, stored on `users.storefront` (an allowed
 * update key in the Firestore rules). The deep drag-builder is Phase 5; these
 * are the always-available basics that make a storefront feel like *theirs*.
 */
export interface StorefrontConfig {
  banner?: string; // banner image URL
  accent?: string; // hex accent color
  headline?: string; // short tagline under the name
  location?: string;
  ctaLabel?: string; // e.g. "Work with me"
  ctaUrl?: string; // where the primary CTA points (Discord, form, email…)
  // Section visibility (the storefront "builder" — creators toggle what shows).
  hideLinks?: boolean;
  hideListings?: boolean;
  hideUpdates?: boolean;
  hideAbout?: boolean;
  // Order the movable sections appear in on the public storefront. Values are
  // section keys ("links" | "listings" | "updates" | "about"); unknown or
  // missing keys fall back to the default order. See lib/storefront/sections.ts.
  // Superseded by `pages` once the creator saves from the storefront builder.
  sectionOrder?: string[];
  /** The multi-page mini-site (storefront builder). When present, replaces the
   *  legacy section layout. Shape in lib/storefront/blocks.ts. */
  pages?: import("@/lib/storefront/blocks").StorefrontPage[];
  /** Unpublished working copy (+ optional scheduled publishAt). */
  draft?: import("@/lib/storefront/blocks").StorefrontDraft;
  /** Pro/Pro Max only: opt back INTO the "Powered by MC Dev" mark (free plans
   *  always show it; enforcement is server-side at render). */
  showWatermark?: boolean;
}

/** `site_config/global` — platform-wide flags. */
export interface SiteConfig {
  maintenanceMode?: boolean;
  [key: string]: unknown;
}

/** `domains/{domain}` — custom-hostname / subdomain lookup for middleware. */
export interface DomainDoc {
  uid: string;
  handle?: string;
  type: "subdomain" | "custom";
  status: "pending" | "verified";
  verifiedAt?: Date | number | null;
}

/** Resolved, normalised identity used across server code. */
export interface SessionUser {
  uid: string;
  email?: string;
  emailVerified: boolean;
  isAdmin: boolean;
}

export function isAdminUser(u: Pick<UserDoc, "role" | "isAdmin">): boolean {
  return u.role === "admin" || u.isAdmin === true;
}

export function subscriptionTier(u: Pick<UserDoc, "subscription">): SubscriptionTier {
  return u.subscription?.tier ?? "free";
}
