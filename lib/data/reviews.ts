import { edgeRunQuery } from "@/lib/firebase/edge";

export interface Review {
  id: string;
  rating: number;
  comment?: string;
  reviewerName?: string;
  createdAt?: number;
}

interface RawReview {
  rating?: number;
  comment?: string;
  reviewText?: string;
  reviewerName?: string;
  createdAt?: Date | number;
}

/** Approved reviews for a listing, newest first. Empty when none — no filler. */
export async function getReviews(listingId: string, limit = 20): Promise<Review[]> {
  const rows = await edgeRunQuery<RawReview>("reviews", {
    where: [{ field: "productId", op: "EQUAL", value: listingId }],
    limit,
  });
  return rows
    .map((r) => ({
      id: r.id,
      rating: typeof r.rating === "number" ? r.rating : 0,
      comment: r.comment ?? r.reviewText,
      reviewerName: r.reviewerName,
      createdAt: r.createdAt instanceof Date ? r.createdAt.getTime() : (r.createdAt as number | undefined),
    }))
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
}
