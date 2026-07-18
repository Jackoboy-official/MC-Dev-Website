"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  collection,
  query,
  limit,
  onSnapshot,
  doc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import { Send, Loader2, MessageSquare } from "lucide-react";
import { db } from "@/lib/firebase/client";
import type { ConversationSummary } from "@/lib/data/messages";
import { cn } from "@/lib/utils/cn";

/** Deterministic conversation id (mirrors lib/data/messages, kept client-safe). */
function conversationId(a: string, b: string): string {
  return [a, b].sort().join("__");
}

interface Msg {
  id: string;
  senderId: string;
  text: string;
  createdAt?: { toMillis?: () => number } | number | null;
}
function ms(v: Msg["createdAt"]): number {
  if (v == null) return 0;
  if (typeof v === "number") return v;
  return typeof v.toMillis === "function" ? v.toMillis() : 0;
}

export function MessagesInbox({
  me,
  conversations,
  composeTarget,
  initialConvId,
}: {
  me: string;
  conversations: ConversationSummary[];
  composeTarget: { uid: string; name: string; handle?: string } | null;
  initialConvId: string | null;
}) {
  // Merge a compose target that isn't in the list yet.
  const threads = useMemo(() => {
    const list = [...conversations];
    if (composeTarget && !list.some((c) => c.otherUid === composeTarget.uid)) {
      list.unshift({
        id: conversationId(me, composeTarget.uid),
        otherUid: composeTarget.uid,
        otherName: composeTarget.name,
        otherHandle: composeTarget.handle,
        lastMessage: "",
        unread: false,
      });
    }
    return list;
  }, [conversations, composeTarget, me]);

  const firstId =
    initialConvId ||
    (composeTarget ? conversationId(me, composeTarget.uid) : threads[0]?.id) ||
    null;
  const [activeId, setActiveId] = useState<string | null>(firstId);
  const active = threads.find((t) => t.id === activeId) ?? null;

  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeId) return;
    const q = query(collection(db(), "conversations", activeId, "messages"), limit(200));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Msg, "id">) }));
        list.sort((a, b) => ms(a.createdAt) - ms(b.createdAt));
        setMessages(list);
      },
      () => setMessages([]),
    );
  }, [activeId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
    // Mark the open thread read.
    if (activeId && active && !active.otherUid.startsWith("__pending")) {
      updateDoc(doc(db(), "conversations", activeId), { [`lastReadBy.${me}`]: serverTimestamp() }).catch(() => {});
    }
  }, [messages, activeId, active, me]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || !active) return;
    setSending(true);
    setText("");
    try {
      await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toUid: active.otherUid, text: body }),
      });
    } finally {
      setSending(false);
    }
  }

  if (threads.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line px-6 py-16 text-center">
        <MessageSquare size={22} className="mx-auto mb-3 text-ink-faint" aria-hidden />
        <p className="text-[0.9rem] text-ink-muted">
          No conversations yet. Message a creator from their storefront to start one.
        </p>
      </div>
    );
  }

  return (
    <div className="grid h-[32rem] grid-cols-1 overflow-hidden rounded-2xl border border-line bg-surface sm:grid-cols-[16rem_minmax(0,1fr)]">
      {/* Thread list */}
      <aside className={cn("border-r border-line", active && "hidden sm:block")}>
        <ul className="h-full overflow-y-auto">
          {threads.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => setActiveId(t.id)}
                className={cn(
                  "flex w-full flex-col items-start gap-0.5 border-b border-line/60 px-4 py-3 text-left transition-colors hover:bg-surface-hover",
                  activeId === t.id && "bg-surface-hover",
                )}
              >
                <span className="flex w-full items-center gap-2">
                  <span className="truncate text-[0.88rem] font-semibold text-ink">{t.otherName}</span>
                  {t.unread && <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-grove-500" aria-hidden />}
                </span>
                {t.lastMessage && (
                  <span className="line-clamp-1 text-[0.78rem] text-ink-muted">{t.lastMessage}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      {/* Thread */}
      <section className="flex min-w-0 flex-col">
        {active ? (
          <>
            <header className="flex items-center gap-2 border-b border-line px-4 py-3">
              <button type="button" onClick={() => setActiveId(null)} className="text-ink-muted sm:hidden">
                ←
              </button>
              {active.otherHandle ? (
                <Link href={`/@${active.otherHandle}`} className="font-semibold text-ink hover:text-grove-300">
                  {active.otherName}
                </Link>
              ) : (
                <span className="font-semibold text-ink">{active.otherName}</span>
              )}
            </header>

            <div className="flex-1 space-y-2 overflow-y-auto p-4">
              {messages.length === 0 ? (
                <p className="py-8 text-center text-[0.82rem] text-ink-faint">
                  Say hello — this is the start of your conversation.
                </p>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className={cn("flex", m.senderId === me ? "justify-end" : "justify-start")}>
                    <span
                      className={cn(
                        "max-w-[75%] whitespace-pre-line rounded-2xl px-3.5 py-2 text-[0.88rem] leading-relaxed",
                        m.senderId === me
                          ? "bg-grove-500 text-white"
                          : "border border-line bg-bg text-ink",
                      )}
                    >
                      {m.text}
                    </span>
                  </div>
                ))
              )}
              <div ref={endRef} />
            </div>

            <form onSubmit={send} className="flex items-center gap-2 border-t border-line p-3">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Write a message…"
                className="flex-1 rounded-full border border-line bg-bg px-4 py-2 text-[0.88rem] text-ink placeholder:text-ink-faint focus:border-grove-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                className="grid h-10 w-10 place-items-center rounded-full bg-grove-500 text-white transition-colors hover:bg-grove-400 disabled:opacity-40"
                aria-label="Send"
              >
                {sending ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Send size={16} aria-hidden />}
              </button>
            </form>
          </>
        ) : (
          <div className="hidden flex-1 place-items-center text-[0.85rem] text-ink-faint sm:grid">
            Pick a conversation.
          </div>
        )}
      </section>
    </div>
  );
}
