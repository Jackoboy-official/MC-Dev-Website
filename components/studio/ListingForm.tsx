"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { addDoc, collection as coll, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { Loader2, X, Upload, ImagePlus } from "lucide-react";
import { db, storage } from "@/lib/firebase/client";
import { useAuth } from "@/lib/auth/AuthProvider";
import { scanImage } from "@/lib/content/scanImage";
import { Button } from "@/components/ui/Button";
import { authFieldClass } from "@/components/auth/AuthShell";
import type { ListingType } from "@/lib/data/listings";

const TYPES: { value: ListingType; label: string }[] = [
  { value: "plugin", label: "Plugin" },
  { value: "mod", label: "Mod" },
  { value: "model", label: "3D Model" },
  { value: "asset", label: "Asset (world, schematic, setup…)" },
  { value: "service", label: "Service" },
];

const TYPE_TO_COLLECTION: Record<ListingType, string> = {
  plugin: "products",
  mod: "products",
  model: "models",
  asset: "products",
  mix: "mixes",
  service: "services",
};

function imgPath(c: string, id: string, uid: string, name: string) {
  const f = `${Date.now()}-${name}`;
  return c === "models" ? `models/${uid}/${id}/${f}` : `${c}/${id}/images/${f}`;
}
function filePath(c: string, id: string, uid: string, name: string) {
  const f = `${Date.now()}-${name}`;
  if (c === "models") return `models/${uid}/${id}/${f}`;
  if (c === "mixes") return `mixes/${id}/${f}`;
  return `products/${id}/files/${f}`;
}

export interface EditingListing {
  collection: string;
  id: string;
  type: ListingType;
  data: Record<string, unknown>;
}

export function ListingForm({ editing }: { editing?: EditingListing }) {
  const router = useRouter();
  const { user, profile } = useAuth();
  const isEdit = Boolean(editing);
  const d = editing?.data ?? {};

  const [type, setType] = useState<ListingType>(editing?.type ?? "plugin");
  const [images, setImages] = useState<string[]>((d.images as string[]) ?? []);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [existingFile] = useState<string>((d.downloadUrl as string) || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const collectionName = isEdit ? editing!.collection : TYPE_TO_COLLECTION[type];
  const needsFile = type !== "service";

  async function onAddImages(files: FileList | null) {
    if (!files) return;
    setError(null);
    for (const f of Array.from(files)) {
      const scan = await scanImage(f);
      if (!scan.ok) {
        setError(scan.reason ?? "Invalid image.");
        return;
      }
    }
    setNewImages((prev) => [...prev, ...Array.from(files)]);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    const creatorName = (profile?.name as string) || profile?.username || user.displayName || "";

    const base: Record<string, unknown> = {
      name: String(form.get("name")).trim(),
      title: String(form.get("name")).trim(),
      shortDesc: String(form.get("shortDesc")).trim(),
      description: String(form.get("description")).trim(),
      price: Number(form.get("price")) || 0,
      category: String(form.get("category")).trim(),
      mcVersion: String(form.get("mcVersion")).trim(),
      loader: String(form.get("loader")).trim(),
      tags: String(form.get("tags")).split(",").map((t) => t.trim()).filter(Boolean),
      updatedAt: serverTimestamp(),
    };

    try {
      let id = editing?.id;
      const c = collectionName;

      if (!isEdit) {
        const created = await addDoc(coll(db(), c), {
          ...base,
          type,
          creatorId: user.uid,
          creatorName,
          status: "pending_review",
          downloads: 0,
          images: [],
          createdAt: serverTimestamp(),
        });
        id = created.id;
      }

      // Upload new images + file, then persist URLs.
      const uploadedImages: string[] = [];
      for (const f of newImages) {
        const r = ref(storage(), imgPath(c, id!, user.uid, f.name));
        await uploadBytes(r, f);
        uploadedImages.push(await getDownloadURL(r));
      }
      let downloadUrl = existingFile;
      if (needsFile && file) {
        const r = ref(storage(), filePath(c, id!, user.uid, file.name));
        await uploadBytes(r, file);
        downloadUrl = await getDownloadURL(r);
      }

      await updateDoc(doc(db(), c, id!), {
        ...base,
        images: [...images, ...uploadedImages],
        ...(downloadUrl ? { downloadUrl } : {}),
      });

      router.push("/studio/listings");
    } catch (err) {
      console.error(err);
      setError("Couldn't save the listing. Check your files and try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      {!isEdit && (
        <Field label="Type">
          <select value={type} onChange={(e) => setType(e.target.value as ListingType)} className={authFieldClass}>
            {TYPES.map((t) => <option key={t.value} value={t.value} className="bg-surface-raised">{t.label}</option>)}
          </select>
        </Field>
      )}

      <Field label="Name">
        <input name="name" required defaultValue={(d.name as string) || (d.title as string) || ""} className={authFieldClass} placeholder="e.g. EssentialsPro" />
      </Field>
      <Field label="Short description">
        <input name="shortDesc" defaultValue={(d.shortDesc as string) || ""} className={authFieldClass} placeholder="One line buyers see first." />
      </Field>
      <Field label="Description">
        <textarea name="description" rows={6} defaultValue={(d.description as string) || ""} className={`${authFieldClass} resize-y`} placeholder="What it does, how to install, what's included." />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Price (USD)" hint="0 = free">
          <input name="price" type="number" min="0" step="0.01" defaultValue={(d.price as number) ?? 0} className={authFieldClass} placeholder="0" />
        </Field>
        <Field label="Category">
          <input name="category" defaultValue={(d.category as string) || ""} className={authFieldClass} placeholder="e.g. Economy" />
        </Field>
        <Field label="MC version">
          <input name="mcVersion" defaultValue={(d.mcVersion as string) || ""} className={authFieldClass} placeholder="1.21" />
        </Field>
        <Field label="Loader / platform">
          <input name="loader" defaultValue={(d.loader as string) || ""} className={authFieldClass} placeholder="Paper, Fabric…" />
        </Field>
      </div>
      <Field label="Tags" hint="comma-separated">
        <input name="tags" defaultValue={((d.tags as string[]) ?? []).join(", ")} className={authFieldClass} placeholder="economy, gui, 1.21" />
      </Field>

      {/* Images */}
      <div>
        <p className="mb-2 text-[0.82rem] font-medium text-ink-muted">Images</p>
        <div className="flex flex-wrap gap-3">
          {[...images, ...newImages.map((f) => URL.createObjectURL(f))].map((src, i) => (
            <span key={src} className="relative h-20 w-28 overflow-hidden rounded-xl border border-line">
              <Image src={src} alt="" fill unoptimized sizes="112px" className="object-cover" />
              <button
                type="button"
                onClick={() => {
                  if (i < images.length) setImages((p) => p.filter((_, j) => j !== i));
                  else setNewImages((p) => p.filter((_, j) => j !== i - images.length));
                }}
                className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-bg/80 text-ink"
                aria-label="Remove image"
              >
                <X size={13} aria-hidden />
              </button>
            </span>
          ))}
          <label className="flex h-20 w-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line-strong text-ink-muted transition-colors hover:border-grove-500 hover:text-ink">
            <ImagePlus size={18} aria-hidden />
            <span className="text-[0.7rem]">Add</span>
            <input type="file" accept="image/*" multiple hidden onChange={(e) => onAddImages(e.target.files)} />
          </label>
        </div>
      </div>

      {/* Downloadable file */}
      {needsFile && (
        <Field label="Downloadable file" hint={existingFile ? "A file is already attached — upload to replace it." : "The .jar / .zip buyers receive."}>
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-line-strong px-4 py-3 text-[0.88rem] text-ink-muted transition-colors hover:border-grove-500">
            <Upload size={16} aria-hidden />
            {file ? file.name : "Choose a file"}
            <input type="file" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
        </Field>
      )}

      {error && <p className="text-[0.85rem] text-danger">{error}</p>}

      <div className="flex items-center gap-3 border-t border-line pt-5">
        <Button type="submit" size="md" className="rounded-full" disabled={busy}>
          {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : isEdit ? "Save changes" : "Publish listing"}
        </Button>
        <span className="text-[0.78rem] text-ink-faint">New listings go live after a quick review.</span>
      </div>
    </form>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[0.82rem] font-medium text-ink-muted">{label}</span>
      {children}
      {hint && <span className="text-[0.76rem] text-ink-faint">{hint}</span>}
    </label>
  );
}
