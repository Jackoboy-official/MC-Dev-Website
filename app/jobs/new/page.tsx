import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { Container } from "@/components/ui/Container";
import { JobPostForm } from "@/components/jobs/JobPostForm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Post a job",
  description: "Describe the Minecraft work you need and get quotes from creators.",
  robots: { index: false },
};

export default async function NewJobPage() {
  const jar = await cookies();
  const token = await verifyFirebaseIdToken(jar.get("__session")?.value);
  if (!token) redirect("/signin?next=/jobs/new");

  return (
    <Container className="py-10 md:py-14">
      <div className="mx-auto max-w-2xl">
        <h1 className="font-display text-[clamp(1.8rem,3.5vw,2.4rem)] font-extrabold tracking-[-0.02em] text-ink">
          Post a job
        </h1>
        <p className="mb-8 mt-2 text-[0.98rem] leading-relaxed text-ink-muted">
          Tell creators what you need. You'll get quotes, pick one, and fund it in escrow — the
          money only moves when you approve the finished work.
        </p>
        <JobPostForm />
      </div>
    </Container>
  );
}
