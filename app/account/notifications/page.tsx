import type { Metadata } from "next";
import { NotificationsList } from "@/components/account/NotificationsList";

export const metadata: Metadata = { title: "Notifications", robots: { index: false } };

export default function NotificationsPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
        Notifications
      </h1>
      <p className="mt-2 text-[0.98rem] text-ink-muted">Reviews, follows, messages, and updates on your work.</p>
      <div className="mt-6">
        <NotificationsList />
      </div>
    </div>
  );
}
