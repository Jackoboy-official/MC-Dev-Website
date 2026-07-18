"use client";

import { use, useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { Loader2 } from "lucide-react";
import { db } from "@/lib/firebase/client";
import { ListingForm, type EditingListing } from "@/components/studio/ListingForm";
import type { ListingType } from "@/lib/data/listings";

const TYPE_TO_COLLECTION: Record<string, string> = {
  plugin: "products",
  mod: "products",
  model: "models",
  asset: "products",
  mix: "mixes",
  service: "services",
};

export default function EditListingPage({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}) {
  const { type, id } = use(params);
  const [editing, setEditing] = useState<EditingListing | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "notfound">("loading");

  useEffect(() => {
    const collection = TYPE_TO_COLLECTION[type];
    if (!collection) {
      setState("notfound");
      return;
    }
    getDoc(doc(db(), collection, id)).then((snap) => {
      if (!snap.exists()) {
        setState("notfound");
        return;
      }
      setEditing({ collection, id, type: type as ListingType, data: snap.data() });
      setState("ready");
    });
  }, [type, id]);

  if (state === "loading") {
    return <div className="flex min-h-[40vh] items-center justify-center"><Loader2 size={22} className="animate-spin text-ink-muted" aria-hidden /></div>;
  }
  if (state === "notfound" || !editing) {
    return <p className="text-ink-muted">That listing couldn&apos;t be found.</p>;
  }

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
        Edit listing
      </h1>
      <p className="mb-8 mt-2 text-[0.98rem] text-ink-muted">Update your listing&apos;s details, images, or file.</p>
      <ListingForm editing={editing} />
    </div>
  );
}
