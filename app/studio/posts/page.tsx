"use client";

import { useEffect, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, query, serverTimestamp, where } from "firebase/firestore";
import { Loader2, Trash2, Send } from "lucide-react";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/lib/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { authFieldClass } from "@/components/auth/AuthShell";
import { EmptyState } from "@/components/ui/EmptyState";
import { MessagesSquare } from "lucide-react";

interface Post { id: string; text?: string; createdAt?: { seconds: number } }

export default function StudioPostsPage() {
  const { user, profile } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db(), "posts"), where("creatorId", "==", user.uid));
    return onSnapshot(q, (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Post, "id">) }));
      rows.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
      setPosts(rows); setLoading(false);
    }, () => setLoading(false));
  }, [user]);

  async function post() {
    if (!user || !text.trim()) return;
    setBusy(true);
    try {
      await addDoc(collection(db(), "posts"), {
        creatorId: user.uid,
        creatorName: (profile?.name as string) || profile?.username || "",
        text: text.trim(),
        createdAt: serverTimestamp(),
      });
      setText("");
    } finally { setBusy(false); }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">Posts</h1>
      <p className="mt-2 text-[0.98rem] text-ink-muted">Share updates with buyers — they show on your storefront.</p>

      <div className="mt-6 rounded-2xl border border-line bg-surface-raised p-4">
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} className={`${authFieldClass} resize-y`} placeholder="What's new? A release, a sale, an update…" />
        <div className="mt-3">
          <Button onClick={post} size="md" className="rounded-full" disabled={busy || !text.trim()}>
            {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <><Send size={15} aria-hidden /> Post</>}
          </Button>
        </div>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="flex justify-center py-10"><Loader2 size={22} className="animate-spin text-ink-muted" aria-hidden /></div>
        ) : posts.length === 0 ? (
          <EmptyState icon={MessagesSquare} title="No posts yet" body="Your first update will appear here and on your storefront." />
        ) : (
          <ul className="flex flex-col gap-3">
            {posts.map((p) => (
              <li key={p.id} className="flex items-start justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
                <p className="min-w-0 whitespace-pre-line text-[0.92rem] text-ink">{p.text}</p>
                <button type="button" onClick={() => deleteDoc(doc(db(), "posts", p.id))} aria-label="Delete post" className="shrink-0 text-ink-faint hover:text-danger">
                  <Trash2 size={16} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
