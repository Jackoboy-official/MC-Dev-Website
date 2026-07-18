"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { collection, query, where, limit, onSnapshot, doc, updateDoc, writeBatch } from "firebase/firestore";
import { Bell } from "lucide-react";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/lib/auth/AuthProvider";

interface Notif {
  id: string;
  type: string;
  text: string;
  href?: string | null;
  read?: boolean;
  createdAt?: { toMillis?: () => number } | number | null;
}

function ms(v: Notif["createdAt"]): number {
  if (v == null) return 0;
  if (typeof v === "number") return v;
  return typeof v.toMillis === "function" ? v.toMillis() : 0;
}

function ago(t: number): string {
  if (!t) return "";
  const s = Math.floor((Date.now() - t) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

/** Nav notification bell — live unread count + a dropdown of recent items. */
export function NotificationBell() {
  const { user } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<Notif[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) {
      setItems([]);
      return;
    }
    // No orderBy (avoids a composite index); sort client-side.
    const q = query(collection(db(), "notifications"), where("userId", "==", user.uid), limit(30));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Notif, "id">) }));
        list.sort((a, b) => ms(b.createdAt) - ms(a.createdAt));
        setItems(list);
      },
      () => setItems([]),
    );
  }, [user]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  if (!user) return null;
  const unread = items.filter((n) => !n.read).length;

  async function openItem(n: Notif) {
    setOpen(false);
    if (!n.read) updateDoc(doc(db(), "notifications", n.id), { read: true }).catch(() => {});
    if (n.href) router.push(n.href);
  }

  async function markAll() {
    const batch = writeBatch(db());
    items.filter((n) => !n.read).forEach((n) => batch.update(doc(db(), "notifications", n.id), { read: true }));
    batch.commit().catch(() => {});
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-line-strong text-ink-muted transition-colors duration-200 ease-brand hover:border-grove-500 hover:text-ink"
      >
        <Bell size={17} aria-hidden />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid min-w-[18px] place-items-center rounded-full bg-grove-500 px-1 font-mono text-[0.6rem] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+0.6rem)] w-80 overflow-hidden rounded-2xl border border-line bg-surface-raised shadow-2xl shadow-black/40"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <span className="text-[0.85rem] font-semibold text-ink">Notifications</span>
            {unread > 0 && (
              <button type="button" onClick={markAll} className="text-[0.75rem] font-semibold text-grove-300 hover:text-lime">
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-[0.82rem] text-ink-faint">
                Nothing yet. New reviews, follows, and messages show up here.
              </p>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => openItem(n)}
                  className="flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-surface-hover"
                >
                  {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-grove-500" aria-hidden />}
                  <span className={n.read ? "pl-[18px]" : ""}>
                    <span className="block text-[0.85rem] leading-snug text-ink">{n.text}</span>
                    <span className="mt-0.5 block font-mono text-[0.66rem] text-ink-faint">{ago(ms(n.createdAt))}</span>
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
