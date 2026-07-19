"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock, LockOpen, Pin, PinOff, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { FORUM_CATEGORIES } from "@/lib/data/forums-shared";
import { Button } from "@/components/ui/Button";
import { authFieldClass } from "@/components/auth/AuthShell";

async function post(body: Record<string, unknown>): Promise<{ error?: string; id?: string }> {
  const res = await fetch("/api/forums", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { error: data.error ?? "Something went wrong. Try again." };
  return data;
}

/** New-thread form. */
export function NewThreadForm({ defaultCategory }: { defaultCategory?: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!user) {
          router.push("/signin?next=/forums/new");
          return;
        }
        setBusy(true);
        setError(null);
        const f = new FormData(e.currentTarget);
        const category = String(f.get("category"));
        const result = await post({
          action: "create",
          title: f.get("title"),
          category,
          body: f.get("body"),
        });
        if (result.error) {
          setError(result.error);
          setBusy(false);
        } else {
          router.push(`/forums/${category}/${result.id}`);
        }
      }}
      className="flex flex-col gap-5"
    >
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.82rem] font-medium text-ink-muted">Title</span>
        <input
          name="title"
          required
          minLength={8}
          maxLength={120}
          className={authFieldClass}
          placeholder="A clear, searchable question or topic"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.82rem] font-medium text-ink-muted">Category</span>
        <select name="category" defaultValue={defaultCategory ?? "help"} className={authFieldClass}>
          {FORUM_CATEGORIES.map((c) => (
            <option key={c.slug} value={c.slug} className="bg-surface-raised">
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.82rem] font-medium text-ink-muted">Post</span>
        <textarea
          name="body"
          rows={8}
          required
          minLength={10}
          maxLength={10000}
          className={`${authFieldClass} resize-y`}
          placeholder="The details — what you tried, versions, links, screenshots."
        />
      </label>
      {error && <p className="text-[0.85rem] text-danger">{error}</p>}
      <Button type="submit" size="md" className="self-start rounded-full" disabled={busy}>
        {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : "Post thread"}
      </Button>
    </form>
  );
}

/** Reply form on a thread page. */
export function ReplyForm({ threadId }: { threadId: string }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [value, setValue] = useState("");

  if (!loading && !user) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-5 text-center">
        <p className="text-[0.9rem] text-ink-muted">Sign in to join the conversation.</p>
        <Button href={`/signin?next=/forums`} size="sm" className="mt-3 rounded-full">
          Sign in
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const result = await post({ action: "reply", id: threadId, body: value });
        if (result.error) setError(result.error);
        else setValue("");
        setBusy(false);
        router.refresh();
      }}
      className="flex flex-col gap-3"
    >
      <label className="flex flex-col gap-1.5">
        <span className="sr-only">Your reply</span>
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          rows={4}
          required
          minLength={2}
          maxLength={10000}
          className={`${authFieldClass} resize-y`}
          placeholder="Write a reply…"
        />
      </label>
      {error && <p className="text-[0.85rem] text-danger">{error}</p>}
      <Button type="submit" size="sm" className="self-start rounded-full" disabled={busy || loading}>
        {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : "Reply"}
      </Button>
    </form>
  );
}

/** SHIELD moderation controls, shown to admins on a thread. */
export function ModControls({
  threadId,
  locked,
  pinned,
  category,
}: {
  threadId: string;
  locked: boolean;
  pinned: boolean;
  category: string;
}) {
  const router = useRouter();
  const { profile } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);

  const isAdmin = profile?.role === "admin" || profile?.isAdmin === true;
  if (!isAdmin) return null;

  async function run(action: string) {
    setBusy(action);
    await post({ action, id: threadId });
    setBusy(null);
    if (action === "remove") router.push(`/forums/${category}`);
    else router.refresh();
  }

  const btn =
    "inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[0.78rem] font-medium text-ink-muted transition-colors hover:border-line-strong hover:text-ink disabled:opacity-40";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-mono text-[0.62rem] uppercase tracking-[0.1em] text-ink-faint">
        Shield
      </span>
      <button type="button" disabled={busy !== null} onClick={() => run(locked ? "unlock" : "lock")} className={btn}>
        {locked ? <LockOpen size={13} aria-hidden /> : <Lock size={13} aria-hidden />}
        {locked ? "Unlock" : "Lock"}
      </button>
      <button type="button" disabled={busy !== null} onClick={() => run(pinned ? "unpin" : "pin")} className={btn}>
        {pinned ? <PinOff size={13} aria-hidden /> : <Pin size={13} aria-hidden />}
        {pinned ? "Unpin" : "Pin"}
      </button>
      <button
        type="button"
        disabled={busy !== null}
        onClick={() => {
          if (window.confirm("Delete this thread and its replies? This can't be undone.")) run("remove");
        }}
        className={`${btn} hover:border-danger hover:text-danger`}
      >
        <Trash2 size={13} aria-hidden />
        Delete
      </button>
    </div>
  );
}
