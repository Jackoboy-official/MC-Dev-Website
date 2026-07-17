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

  [key: string]: unknown;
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
