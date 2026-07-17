"use client";

import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, query, updateDoc, where } from "firebase/firestore";
import { Loader2, MailQuestion } from "lucide-react";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/lib/auth/AuthProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils/cn";

interface Quote { id: string; message?: string; serviceName?: string; status?: string; clientName?: string; createdAt?: { seconds: number } }

export default function StudioQuotesPage() {
  const { user } = useAuth();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db(), "quotes"), where("creatorId", "==", user.uid));
    return onSnapshot(q, (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Quote, "id">) }));
      rows.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
      setQuotes(rows); setLoading(false);
    }, () => setLoading(false));
  }, [user]);

  const setStatus = (id: string, status: string) => updateDoc(doc(db(), "quotes", id), { status });

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">Quote requests</h1>
      <p className="mt-2 text-[0.98rem] text-ink-muted">Clients asking about your services.</p>

      <div className="mt-8">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 size={22} className="animate-spin text-ink-muted" aria-hidden /></div>
        ) : quotes.length === 0 ? (
          <EmptyState icon={MailQuestion} title="No requests yet" body="When someone requests a quote on one of your services, it lands here." />
        ) : (
          <ul className="flex flex-col gap-3">
            {quotes.map((q) => (
              <li key={q.id} className="rounded-2xl border border-line bg-surface p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-display text-[0.98rem] font-semibold text-ink">{q.serviceName || "Service request"}</p>
                  <span className={cn("rounded-full border px-2.5 py-1 font-mono text-[0.6rem] font-bold uppercase tracking-[0.06em]",
                    q.status === "accepted" ? "border-grove-500/50 text-grove-200" : q.status === "declined" ? "border-danger/40 text-danger" : "border-warning/40 text-warning")}>
                    {q.status || "pending"}
                  </span>
                </div>
                {q.clientName && <p className="mt-1 text-[0.8rem] text-ink-muted">from {q.clientName}</p>}
                {q.message && <p className="mt-2 whitespace-pre-line text-[0.9rem] text-ink-muted">{q.message}</p>}
                {(q.status ?? "pending") === "pending" && (
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => setStatus(q.id, "accepted")} className="rounded-full bg-grove-500 px-4 py-1.5 text-[0.82rem] font-semibold text-white hover:bg-grove-400">Accept</button>
                    <button type="button" onClick={() => setStatus(q.id, "declined")} className="rounded-full border border-line-strong px-4 py-1.5 text-[0.82rem] font-semibold text-ink hover:border-danger">Decline</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
