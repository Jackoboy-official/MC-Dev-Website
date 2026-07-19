import Image from "next/image";
import { MapPin, BadgeCheck, Package } from "lucide-react";
import type { UserDoc, StorefrontConfig } from "@/lib/data/types";
import { verificationTier } from "@/lib/data/types";
import { TierBadge } from "@/components/ui/Badge";
import { ShareButton } from "./ShareButton";
import { FollowButton } from "./FollowButton";

function initials(name: string): string {
  return name.trim().slice(0, 2).toUpperCase();
}

/**
 * Storefront identity — the top of a creator's homebase. Banner + overlapping
 * avatar + name/handle/tagline + a primary "work with me" CTA. Themed by the
 * creator's accent (inherited via --sf-accent from the page wrapper).
 */
export function StorefrontHeader({
  profile,
  handle,
  listingCount,
  creatorId,
  following,
  followerCount,
  isSelf,
}: {
  profile: UserDoc;
  handle: string;
  listingCount: number;
  creatorId: string;
  following: boolean;
  followerCount: number;
  isSelf: boolean;
}) {
  const sf: StorefrontConfig = profile.storefront ?? {};
  const name = profile.name || profile.displayName || handle;
  const avatar = profile.avatar;
  const headline = sf.headline || profile.bio;
  const tier = verificationTier(profile);

  return (
    <header>
      {/* Banner */}
      <div className="relative h-44 w-full overflow-hidden sm:h-56 md:h-64">
        {sf.banner ? (
          <Image src={sf.banner} alt="" fill priority unoptimized sizes="100vw" className="object-cover" />
        ) : (
          <div
            className="h-full w-full"
            style={{
              background:
                "radial-gradient(120% 140% at 50% -20%, color-mix(in oklab, var(--sf-accent) 32%, transparent) 0%, transparent 60%), var(--color-bg)",
            }}
          />
        )}
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-bg to-transparent" />
      </div>

      {/* Identity — relative + z so the banner's fade overlay can't paint over
          the avatar's overlapping top half. */}
      <div className="relative z-10 mx-auto -mt-14 flex max-w-[52rem] flex-col items-center px-6 text-center">
        <span className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-3xl border-4 border-bg bg-grove-800 font-display text-3xl font-bold text-lime shadow-xl shadow-black/40">
          {avatar ? (
            <Image src={avatar} alt={name} width={112} height={112} unoptimized className="h-full w-full object-cover" />
          ) : (
            initials(name)
          )}
        </span>

        <h1 className="mt-4 flex items-center gap-2 font-display text-[clamp(1.9rem,4.5vw,2.8rem)] font-extrabold tracking-[-0.02em] text-ink">
          {name}
          {profile.isCreator === true && (
            <BadgeCheck size={24} style={{ color: "var(--sf-accent)" }} aria-label="Verified creator" />
          )}
        </h1>
        <p className="mt-1 font-mono text-[0.9rem] text-ink-muted">@{handle}</p>

        {tier && (
          <div className="mt-3">
            <TierBadge tier={tier} />
          </div>
        )}

        {headline && (
          <p className="mt-4 max-w-xl text-[1.02rem] leading-relaxed text-ink-muted">{headline}</p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[0.82rem] text-ink-faint">
          <span className="inline-flex items-center gap-1.5">
            <Package size={14} aria-hidden />
            <strong className="text-ink">{listingCount}</strong>{" "}
            {listingCount === 1 ? "listing" : "listings"}
          </span>
          {followerCount > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <strong className="text-ink">{followerCount}</strong>{" "}
              {followerCount === 1 ? "follower" : "followers"}
            </span>
          )}
          {sf.location && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={14} aria-hidden />
              {sf.location}
            </span>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {sf.ctaUrl && (
            <a
              href={sf.ctaUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex items-center rounded-full px-6 py-2.5 text-[0.9rem] font-bold text-white transition-transform duration-200 ease-brand hover:-translate-y-0.5"
              style={{ backgroundColor: "var(--sf-accent)" }}
            >
              {sf.ctaLabel || "Work with me"}
            </a>
          )}
          <FollowButton
            creatorId={creatorId}
            initialFollowing={following}
            initialCount={followerCount}
            isSelf={isSelf}
          />
          {!isSelf && (
            <a
              href={`/account/messages?to=${creatorId}`}
              className="inline-flex items-center gap-2 rounded-full border border-line-strong px-5 py-2.5 text-[0.9rem] font-bold text-ink transition-colors hover:border-grove-500 hover:text-grove-300"
            >
              Message
            </a>
          )}
          <ShareButton handle={handle} />
        </div>
      </div>
    </header>
  );
}
