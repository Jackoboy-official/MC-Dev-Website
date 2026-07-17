"use client";

import { useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { CheckCircle2 } from "lucide-react";
import { db } from "@/lib/firebase/client";
import { Button } from "@/components/ui/Button";

const fieldClass =
  "w-full rounded-xl border border-line bg-surface px-4 py-3 text-[0.95rem] text-ink outline-none transition-colors duration-200 ease-brand placeholder:text-ink-faint focus-visible:border-grove-500";

/**
 * Real contact / appeal form. Writes to the `contact_messages` collection via
 * the Firestore Web SDK (rules allow public create). `kind` tags the message so
 * appeals and general enquiries land in the same inbox, distinguishable.
 */
export function ContactForm({
  kind = "contact",
  defaultSubject = "",
}: {
  kind?: "contact" | "appeal";
  defaultSubject?: string;
}) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setState("sending");
    try {
      await addDoc(collection(db(), "contact_messages"), {
        type: kind,
        name: String(data.get("name") ?? "").trim(),
        email: String(data.get("email") ?? "").trim(),
        subject: String(data.get("subject") ?? "").trim(),
        message: String(data.get("message") ?? "").trim(),
        status: "new",
        createdAt: serverTimestamp(),
      });
      form.reset();
      setState("sent");
    } catch {
      setState("error");
    }
  }

  if (state === "sent") {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-grove-700/60 bg-grove-800/25 px-6 py-12 text-center">
        <CheckCircle2 size={32} className="text-lime" aria-hidden />
        <h2 className="mt-4 font-display text-xl font-bold text-ink">Message sent</h2>
        <p className="mt-2 max-w-sm text-[0.92rem] text-ink-muted">
          Thanks — we&apos;ve got it. We&apos;ll get back to you at the email you provided.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-[0.82rem] font-medium text-ink-muted">Your name</span>
          <input name="name" required autoComplete="name" className={fieldClass} placeholder="Alex Rivera" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[0.82rem] font-medium text-ink-muted">Email</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            className={fieldClass}
            placeholder="you@example.com"
          />
        </label>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.82rem] font-medium text-ink-muted">Subject</span>
        <input name="subject" required defaultValue={defaultSubject} className={fieldClass} placeholder="How can we help?" />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.82rem] font-medium text-ink-muted">Message</span>
        <textarea name="message" required rows={6} className={`${fieldClass} resize-y`} placeholder="Tell us what's going on…" />
      </label>

      {state === "error" && (
        <p className="text-[0.85rem] text-danger">
          Something went wrong sending that. Please try again in a moment.
        </p>
      )}

      <div className="flex items-center gap-4">
        <Button type="submit" size="md" className="rounded-full" disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : "Send message"}
        </Button>
      </div>
    </form>
  );
}
