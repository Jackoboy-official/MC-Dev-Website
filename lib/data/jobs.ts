import "server-only";
import { adminDb } from "@/lib/firebase/admin";

/**
 * The jobs board: clients post work they need done, creators apply with a
 * quote, the client accepts one and funds it through the existing escrow
 * system. All writes go through /api/jobs (server-authoritative); these are
 * the server reads for the /jobs pages (Node runtime).
 */

export * from "./jobs-shared";
import type { JobPost, JobApplication, JobApplicationStatus } from "./jobs-shared";

function ms(v: unknown): number | undefined {
  if (v && typeof v === "object" && "toMillis" in v) {
    return (v as { toMillis(): number }).toMillis();
  }
  return typeof v === "number" ? v : undefined;
}

function toJob(id: string, x: FirebaseFirestore.DocumentData): JobPost {
  return {
    id,
    title: x.title ?? "Untitled job",
    description: x.description ?? "",
    category: x.category ?? "Other",
    budgetMin: typeof x.budgetMin === "number" ? x.budgetMin : 0,
    budgetMax: typeof x.budgetMax === "number" ? x.budgetMax : 0,
    deadline: x.deadline || undefined,
    status: x.status ?? "open",
    clientId: x.clientId,
    clientName: x.clientName ?? "",
    awardedTo: x.awardedTo || undefined,
    applicationCount: typeof x.applicationCount === "number" ? x.applicationCount : 0,
    createdAt: ms(x.createdAt),
  };
}

/** Open jobs, newest first. Returns [] on a read failure (e.g. expired dev
 *  credentials) — the board shows an honest empty state instead of crashing. */
export async function getOpenJobs(limit = 60): Promise<JobPost[]> {
  try {
    const snap = await adminDb()
      .collection("job_posts")
      .where("status", "==", "open")
      .limit(limit)
      .get();
    return snap.docs
      .map((d) => toJob(d.id, d.data()))
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  } catch (err) {
    console.error("[jobs] getOpenJobs failed:", err);
    return [];
  }
}

/** All of one client's job posts, newest first (any status). */
export async function getJobsByClient(uid: string, limit = 30): Promise<JobPost[]> {
  try {
    const snap = await adminDb()
      .collection("job_posts")
      .where("clientId", "==", uid)
      .limit(limit)
      .get();
    return snap.docs
      .map((d) => toJob(d.id, d.data()))
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  } catch (err) {
    console.error("[jobs] getJobsByClient failed:", err);
    return [];
  }
}

export async function getJob(id: string): Promise<JobPost | null> {
  const snap = await adminDb().collection("job_posts").doc(id).get();
  return snap.exists ? toJob(snap.id, snap.data()!) : null;
}

/** Applications on a job, newest first. Server-only — the page decides who sees what. */
export async function getJobApplications(jobId: string): Promise<JobApplication[]> {
  const snap = await adminDb()
    .collection("job_posts")
    .doc(jobId)
    .collection("applications")
    .get();
  return snap.docs
    .map((d) => {
      const x = d.data();
      return {
        id: d.id,
        creatorId: x.creatorId,
        creatorName: x.creatorName ?? "",
        creatorHandle: x.creatorHandle || undefined,
        price: typeof x.price === "number" ? x.price : 0,
        days: typeof x.days === "number" ? x.days : undefined,
        message: x.message ?? "",
        status: (x.status ?? "pending") as JobApplicationStatus,
        createdAt: ms(x.createdAt),
      };
    })
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
}
