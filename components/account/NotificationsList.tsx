"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, query, where, limit, onSnapshot, doc, updateDoc } from "firebase/firestore";
import { Bell, Star, UserPlus, MessageSquare, Package, Megaphone } from "lucide-react";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/lib/auth/AuthProvider";
import { cn } from "@/lib/utils/cn";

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

const ICONS: Record<string, typeof Bell> = {
  review: Star,
  follow: UserPlus,
  message: MessageSquare,
  new_work: Package,
  listing_approved: Package,
  listing_rejected: Package,
  sale: Megaphone,
};

export function NotificationsList() {
  const { user } = useAuth();
  const [items, setItems] = useState<Notif[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db(), "notifications"), where("userId", "==", user.uid), limit(100));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Notif, "id">) }));
        list.sort((a, b) => ms(b.createdAt) - ms(a.createdAt));
        setItems(list);
        setLoaded(true);
      },
      () => setLoaded(true),
    );
  }, [user]);

  if (!loaded) return null;
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line px-6 py-12 text-center">
        <Bell size={22} className="mx-auto mb-3 text-ink-faint" aria-hidden />
        <p className="text-[0.9rem] text-ink-muted">No notifications yet.</p>
      </div>
    );
  }

  function open(n: Notif) {
    if (!n.read) updateDoc(doc(db(), "notifications", n.id), { read: true }).catch(() => {});
  }

  return (
    <ul className="flex flex-col gap-2">
      {items.map((n) => {
        const Icon = ICONS[n.type] ?? Bell;
        const inner = (
          <>
            <span
              className={cn(
                "grid h-9 w-9 shrink-0 place-items-center rounded-xl border",
                n.read ? "border-line text-ink-faint" : "border-grove-700/60 bg-grove-800/40 text-grove-300",
              )}
            >
              <Icon size={16} aria-hidden />
            </span>
            <span className="flex-1 text-[0.9rem] leading-snug text-ink">{n.text}</span>
            {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-grove-500" aria-hidden />}
          </>
        );
        const cls = cn(
          "flex items-start gap-3 rounded-2xl border p-3.5 transition-colors",
          n.read ? "border-line bg-surface/40" : "border-line bg-surface hover:border-line-strong",
        );
        return (
          <li key={n.id}>
            {n.href ? (
              <Link href={n.href} onClick={() => open(n)} className={cls}>
                {inner}
              </Link>
            ) : (
              <div className={cls}>{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
