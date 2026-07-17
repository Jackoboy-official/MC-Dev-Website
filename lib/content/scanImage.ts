/**
 * Content scanner — magic-byte image validation (PLAN §6.6). Confirms an
 * uploaded image's real bytes match a real image format, so a renamed
 * executable can't masquerade as a PNG. Archive/.jar scanning is a follow-up.
 */
const SIGNATURES: { type: string; bytes: number[]; offset?: number }[] = [
  { type: "image/png", bytes: [0x89, 0x50, 0x4e, 0x47] },
  { type: "image/jpeg", bytes: [0xff, 0xd8, 0xff] },
  { type: "image/gif", bytes: [0x47, 0x49, 0x46, 0x38] },
  { type: "image/webp", bytes: [0x52, 0x49, 0x46, 0x46] }, // "RIFF" (WEBP container)
];

export async function scanImage(file: File): Promise<{ ok: boolean; reason?: string }> {
  if (file.size > 10 * 1024 * 1024) return { ok: false, reason: "Image must be under 10 MB." };
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const match = SIGNATURES.find((sig) =>
    sig.bytes.every((b, i) => head[(sig.offset ?? 0) + i] === b),
  );
  if (!match) {
    return { ok: false, reason: "That file isn't a valid PNG, JPG, GIF, or WEBP image." };
  }
  return { ok: true };
}
