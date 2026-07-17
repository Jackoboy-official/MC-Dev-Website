"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { Loader2, Check } from "lucide-react";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/lib/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { authFieldClass } from "@/components/auth/AuthShell";

export function RequestQuoteButton({
  serviceId,
  serviceName,
  creatorId,
  href,
}: {
  serviceId: string;
  serviceName: string;
  creatorId?: string;
  href: string;
}) {
  const { user, profile } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");

  async function send() {
    if (!user) return router.push(`/signin?next=${encodeURIComponent(href)}`);
    if (!msg.trim()) return;
    setState("sending");
    try {
      await addDoc(collection(db(), "quotes"), {
        clientId: user.uid,
        clientName: (profile?.name as string) || profile?.username || "",
        creatorId: creatorId ?? "",
        serviceId,
        serviceName,
        message: msg.trim(),
        status: "pending",
        createdAt: serverTimestamp(),
      });
      setState("sent");
    } catch {
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <p className="mt-3 inline-flex items-center gap-1.5 text-[0.88rem] text-grove-300">
        <Check size={15} aria-hidden /> Request sent — the creator will reply by email.
      </p>
    );
  }

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)} variant="outline" size="lg" className="mt-3 w-full rounded-full">
        Request a quote
      </Button>
    );
  }

  return (
    <div className="mt-3">
      <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={3} className={`${authFieldClass} resize-y`} placeholder="Describe what you need…" />
      <Button onClick={send} size="md" className="mt-2 w-full rounded-full" disabled={state === "sending"}>
        {state === "sending" ? <Loader2 size={16} className="animate-spin" aria-hidden /> : "Send request"}
      </Button>
    </div>
  );
}
