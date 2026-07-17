import { ListingForm } from "@/components/studio/ListingForm";

export default function NewListingPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
        New listing
      </h1>
      <p className="mb-8 mt-2 text-[0.98rem] text-ink-muted">
        Add your work to the marketplace. You keep 100% of every sale.
      </p>
      <ListingForm />
    </div>
  );
}
