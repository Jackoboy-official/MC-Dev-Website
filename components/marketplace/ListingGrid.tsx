import { PackageOpen } from "lucide-react";
import type { Listing } from "@/lib/data/listings";
import { ListingCard } from "./ListingCard";
import { EmptyState } from "@/components/ui/EmptyState";

/**
 * Responsive grid of listing cards with a built-in honest empty state for when
 * nothing matches (or nothing exists yet, pre-launch).
 */
export function ListingGrid({
  listings,
  empty,
}: {
  listings: Listing[];
  empty?: { title: string; body: string; action?: { label: string; href: string } };
}) {
  if (listings.length === 0) {
    return (
      <EmptyState
        icon={PackageOpen}
        title={empty?.title ?? "Nothing here yet"}
        body={
          empty?.body ??
          "This space fills up as creators publish their work. Check back soon — or be one of the first."
        }
        action={empty?.action ?? { label: "Start selling", href: "/signup?intent=sell" }}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {listings.map((l) => (
        <ListingCard key={`${l.collection}-${l.id}`} listing={l} />
      ))}
    </div>
  );
}
