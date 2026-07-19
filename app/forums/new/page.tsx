import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { Container } from "@/components/ui/Container";
import { NewThreadForm } from "@/components/forums/ForumForms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "New thread",
  robots: { index: false },
};

export default async function NewThreadPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const jar = await cookies();
  const token = await verifyFirebaseIdToken(jar.get("__session")?.value);
  if (!token) redirect("/signin?next=/forums/new");
  const { category } = await searchParams;

  return (
    <Container className="py-10 md:py-14">
      <div className="mx-auto max-w-2xl">
        <h1 className="font-display text-[clamp(1.8rem,3.5vw,2.4rem)] font-extrabold tracking-[-0.02em] text-ink">
          Start a thread
        </h1>
        <p className="mb-8 mt-2 text-[0.98rem] leading-relaxed text-ink-muted">
          Good titles get good answers. Keep it specific, keep it kind.
        </p>
        <NewThreadForm defaultCategory={category} />
      </div>
    </Container>
  );
}
