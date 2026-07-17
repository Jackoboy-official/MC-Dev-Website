import { NextResponse, type NextRequest } from "next/server";
import { adminDb, adminStorage, STORAGE_BUCKET } from "@/lib/firebase/admin";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { TYPE_TO_COLLECTION } from "@/lib/stripe/server";

export const runtime = "nodejs";

/** Extract { bucket, path } from a Firebase/GCS/gs URL, or null. */
function parseStorage(url: string): { bucket: string; path: string } | null {
  try {
    if (url.startsWith("gs://")) {
      const rest = url.slice(5);
      const i = rest.indexOf("/");
      return { bucket: rest.slice(0, i), path: rest.slice(i + 1) };
    }
    const u = new URL(url);
    // firebasestorage: /v0/b/{bucket}/o/{encodedPath}
    const fb = u.pathname.match(/\/v0\/b\/([^/]+)\/o\/(.+)$/);
    if (fb) return { bucket: fb[1], path: decodeURIComponent(fb[2]) };
    // storage.googleapis.com/{bucket}/{path}
    if (u.hostname === "storage.googleapis.com") {
      const parts = u.pathname.replace(/^\//, "").split("/");
      return { bucket: parts[0], path: parts.slice(1).join("/") };
    }
  } catch {
    /* fall through */
  }
  return null;
}

/**
 * Ownership-gated download. Verifies the buyer owns the item (it's in their
 * library), then hands back a short-lived signed URL to the file instead of a
 * shareable public link. Falls back to the stored URL only if the object path
 * can't be parsed.
 */
export async function GET(req: NextRequest) {
  const token = await verifyFirebaseIdToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Sign in to download." }, { status: 401 });

  const type = req.nextUrl.searchParams.get("type") ?? "";
  const id = req.nextUrl.searchParams.get("id") ?? "";
  const collection = TYPE_TO_COLLECTION[type];
  if (!collection || !id) return NextResponse.json({ error: "Invalid item." }, { status: 400 });

  const db = adminDb();

  // Ownership check against the canonical library.
  const libSnap = await db.collection("users").doc(token.uid).collection("library").doc("data").get();
  const owned = ((libSnap.data()?.items as { id: string; listingId?: string }[]) ?? []).some(
    (i) => i.id === id || i.listingId === id,
  );
  if (!owned) return NextResponse.json({ error: "You don't own this item." }, { status: 403 });

  const listing = (await db.collection(collection).doc(id).get()).data();
  const fileUrl = (listing?.downloadUrl || listing?.fileUrl) as string | undefined;
  if (!fileUrl) return NextResponse.json({ error: "No file available for this item." }, { status: 404 });

  const parsed = parseStorage(fileUrl);
  if (!parsed) return NextResponse.redirect(fileUrl);

  try {
    const [signed] = await adminStorage()
      .bucket(parsed.bucket || STORAGE_BUCKET)
      .file(parsed.path)
      .getSignedUrl({ action: "read", expires: Date.now() + 5 * 60 * 1000 });
    return NextResponse.redirect(signed);
  } catch (err) {
    console.error("[download] signing failed:", err);
    return NextResponse.redirect(fileUrl);
  }
}
