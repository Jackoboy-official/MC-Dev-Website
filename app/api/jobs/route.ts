import { NextResponse, type NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { createNotification } from "@/lib/data/notifications";

export const runtime = "nodejs";

const MAX_TITLE = 90;
const MAX_DESC = 4000;
const MAX_MESSAGE = 2000;
const MAX_BUDGET = 50000;

/**
 * Jobs-board actions (all server-authoritative):
 *  - create   (client):  post a job
 *  - apply    (creator): quote on an open job — one application per creator
 *  - accept   (client):  pick a quote → job becomes "awarded"; funding happens
 *                        through /api/checkout type=escrow with jobId, so the
 *                        money path re-derives the price from the accepted
 *                        application and is never client-trusted
 *  - close    (client):  close their own post
 */
export async function POST(req: NextRequest) {
  const token = await verifyFirebaseIdToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  let body: {
    action?: string;
    id?: string;
    title?: string;
    description?: string;
    category?: string;
    budgetMin?: number;
    budgetMax?: number;
    deadline?: string;
    price?: number;
    days?: number;
    message?: string;
    applicationId?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const db = adminDb();

  try {
    if (body.action === "create") {
      const title = String(body.title ?? "").trim().slice(0, MAX_TITLE);
      const description = String(body.description ?? "").trim().slice(0, MAX_DESC);
      const category = String(body.category ?? "Other").trim().slice(0, 40);
      const budgetMin = Math.max(0, Math.min(Number(body.budgetMin) || 0, MAX_BUDGET));
      const budgetMax = Math.max(budgetMin, Math.min(Number(body.budgetMax) || 0, MAX_BUDGET));
      if (title.length < 8) {
        return NextResponse.json({ error: "Give your job a descriptive title (at least 8 characters)." }, { status: 400 });
      }
      if (description.length < 30) {
        return NextResponse.json({ error: "Describe the work in at least 30 characters — creators quote better with detail." }, { status: 400 });
      }
      if (budgetMax <= 0) {
        return NextResponse.json({ error: "Set a budget so creators know the range." }, { status: 400 });
      }
      const user = await db.collection("users").doc(token.uid).get();
      const u = user.data() ?? {};
      if (u.banned || u.suspended) {
        return NextResponse.json({ error: "Your account can't post jobs right now." }, { status: 403 });
      }
      const ref = await db.collection("job_posts").add({
        title,
        description,
        category,
        budgetMin,
        budgetMax,
        deadline: body.deadline ? String(body.deadline).slice(0, 40) : "",
        status: "open",
        clientId: token.uid,
        clientName: u.name || u.username || "Client",
        applicationCount: 0,
        createdAt: FieldValue.serverTimestamp(),
      });
      return NextResponse.json({ ok: true, id: ref.id });
    }

    // Everything below operates on an existing job.
    const jobId = body.id;
    if (!jobId) return NextResponse.json({ error: "Missing job." }, { status: 400 });
    const jobRef = db.collection("job_posts").doc(jobId);
    const jobSnap = await jobRef.get();
    if (!jobSnap.exists) return NextResponse.json({ error: "Job not found." }, { status: 404 });
    const job = jobSnap.data()!;

    if (body.action === "apply") {
      if (job.status !== "open") {
        return NextResponse.json({ error: "This job isn't taking applications." }, { status: 409 });
      }
      if (job.clientId === token.uid) {
        return NextResponse.json({ error: "You can't apply to your own job." }, { status: 400 });
      }
      const price = Math.max(1, Math.min(Number(body.price) || 0, MAX_BUDGET));
      const message = String(body.message ?? "").trim().slice(0, MAX_MESSAGE);
      if (!Number(body.price) || message.length < 20) {
        return NextResponse.json({ error: "Include your price and a short pitch (at least 20 characters)." }, { status: 400 });
      }
      const me = await db.collection("users").doc(token.uid).get();
      const u = me.data() ?? {};
      if (u.banned || u.suspended) {
        return NextResponse.json({ error: "Your account can't apply right now." }, { status: 403 });
      }
      const appRef = jobRef.collection("applications").doc(token.uid);
      const existing = await appRef.get();
      if (existing.exists) {
        return NextResponse.json({ error: "You've already applied to this job." }, { status: 409 });
      }
      await appRef.set({
        creatorId: token.uid,
        creatorName: u.name || u.username || "Creator",
        creatorHandle: u.username || "",
        price,
        days: Number(body.days) > 0 ? Math.min(Number(body.days), 365) : null,
        message,
        status: "pending",
        createdAt: FieldValue.serverTimestamp(),
      });
      await jobRef.update({ applicationCount: FieldValue.increment(1) });
      await createNotification(job.clientId, {
        type: "system",
        text: `${u.name || u.username || "A creator"} quoted $${price} on "${job.title}".`,
        href: `/jobs/${jobId}`,
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "accept") {
      if (job.clientId !== token.uid) {
        return NextResponse.json({ error: "Only the poster can accept a quote." }, { status: 403 });
      }
      if (job.status !== "open") {
        return NextResponse.json({ error: "This job was already awarded or closed." }, { status: 409 });
      }
      const applicationId = body.applicationId;
      if (!applicationId) return NextResponse.json({ error: "Missing application." }, { status: 400 });
      const appSnap = await jobRef.collection("applications").doc(applicationId).get();
      if (!appSnap.exists) return NextResponse.json({ error: "Application not found." }, { status: 404 });
      const app = appSnap.data()!;

      await appSnap.ref.update({ status: "accepted" });
      await jobRef.update({ status: "awarded", awardedTo: app.creatorId });
      await createNotification(app.creatorId, {
        type: "sale",
        text: `Your quote on "${job.title}" was accepted! The client is funding escrow now.`,
        href: "/studio/jobs",
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "close") {
      if (job.clientId !== token.uid) {
        return NextResponse.json({ error: "Only the poster can close this job." }, { status: 403 });
      }
      if (job.status === "funded") {
        return NextResponse.json({ error: "A funded job is managed from your hires page." }, { status: 409 });
      }
      await jobRef.update({ status: "closed" });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    console.error("[jobs] error:", err);
    return NextResponse.json({ error: "Could not update the job. Please try again." }, { status: 500 });
  }
}
