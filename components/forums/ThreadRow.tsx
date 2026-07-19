import Link from "next/link";
import { MessagesSquare, Pin, Lock } from "lucide-react";
import type { ForumThread } from "@/lib/data/forums-shared";

function ago(ms?: number): string | null {
  if (!ms) return null;
  const mins = Math.floor((Date.now() - ms) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(ms).toLocaleDateString("en", { month: "short", year: "numeric" });
}

/** One thread in a forum list: title, author, activity. */
export function ThreadRow({ thread, showCategory }: { thread: ForumThread; showCategory?: string }) {
  const when = ago(thread.lastReplyAt);
  return (
    <Link
      href={`/forums/${thread.category}/${thread.id}`}
      className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 transition-all duration-200 ease-brand hover:-translate-y-0.5 hover:border-line-strong hover:bg-surface-raised"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {thread.pinned && <Pin size={13} className="shrink-0 text-lime" aria-label="Pinned" />}
          {thread.locked && <Lock size={13} className="shrink-0 text-ink-faint" aria-label="Locked" />}
          <h3 className="truncate font-display text-[1rem] font-semibold text-ink transition-colors group-hover:text-lime">
            {thread.title}
          </h3>
        </div>
        <p className="mt-1 text-[0.78rem] text-ink-muted">
          {thread.authorName}
          {showCategory && <> · in {showCategory}</>}
          {when && <span className="text-ink-faint"> · {when}</span>}
        </p>
      </div>
      <span className="inline-flex shrink-0 items-center gap-1.5 text-[0.82rem] text-ink-muted">
        <MessagesSquare size={14} aria-hidden />
        {thread.replyCount}
      </span>
    </Link>
  );
}
