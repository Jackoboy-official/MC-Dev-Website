import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { getConversations, resolveOtherUser } from "@/lib/data/messages";
import { MessagesInbox } from "@/components/account/MessagesInbox";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ to?: string; c?: string }>;
}) {
  const { to, c } = await searchParams;
  const jar = await cookies();
  const token = await verifyFirebaseIdToken(jar.get("__session")?.value);
  if (!token) redirect("/signin?next=/account/messages");

  const conversations = await getConversations(token.uid);
  // A ?to=uid starts (or opens) a thread with that user.
  const composeTarget =
    to && to !== token.uid ? await resolveOtherUser(to).catch(() => null) : null;

  return (
    <div>
      <h1 className="mb-6 font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
        Messages
      </h1>
      <MessagesInbox
        me={token.uid}
        conversations={conversations}
        composeTarget={composeTarget}
        initialConvId={c ?? null}
      />
    </div>
  );
}
