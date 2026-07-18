"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, UserCheck, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { cn } from "@/lib/utils/cn";

/**
 * Follow / unfollow a creator from their storefront. Optimistic, with the
 * follower count updating alongside. Signed-out users are sent to sign-in.
 */
export function FollowButton({
  creatorId,
  initialFollowing,
  initialCount,
  isSelf,
}: {
  creatorId: string;
  initialFollowing: boolean;
  initialCount: number;
  isSelf: boolean;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const [following, setFollowing] = useState(initialFollowing);
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);

  if (isSelf) return null;

  async function toggle() {
    if (!user) {
      router.push("/signin");
      return;
    }
    setBusy(true);
    const next = !following;
    setFollowing(next);
    setCount((c) => c + (next ? 1 : -1));
    try {
      const res = await fetch("/api/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ creatorId }),
      });
      const data = (await res.json().catch(() => ({}))) as { following?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error);
      if (typeof data.following === "boolean") setFollowing(data.following);
    } catch {
      // revert on failure
      setFollowing(!next);
      setCount((c) => c + (next ? -1 : 1));
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-[0.9rem] font-bold transition-colors duration-200 ease-brand disabled:opacity-60",
        following
          ? "border-line-strong bg-surface text-ink hover:border-danger/50 hover:text-danger"
          : "border-transparent bg-ink text-bg hover:opacity-90",
      )}
    >
      {busy ? (
        <Loader2 size={15} className="animate-spin" aria-hidden />
      ) : following ? (
        <UserCheck size={15} aria-hidden />
      ) : (
        <UserPlus size={15} aria-hidden />
      )}
      {following ? "Following" : "Follow"}
      {count > 0 && <span className="font-mono text-[0.78rem] opacity-70">{count}</span>}
    </button>
  );
}
