import { ImageResponse } from "next/og";

export const alt = "MC Dev Store — The Zero-Fee Minecraft Marketplace";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Branded social-share card. Brand tokens inlined (satori has no CSS vars). */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: "#101010",
          color: "#edede7",
          padding: 80,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 40 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 60,
              height: 60,
              borderRadius: 16,
              background: "#1a8049",
              color: "#ffffff",
              fontSize: 40,
              fontWeight: 800,
            }}
          >
            ›
          </div>
          <div style={{ display: "flex", fontSize: 30, fontWeight: 700 }}>MC Dev Store</div>
        </div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 800, lineHeight: 1.05, letterSpacing: -3 }}>
          Build it. Sell it. Keep it.
        </div>
        <div style={{ display: "flex", fontSize: 34, color: "#8fc740", marginTop: 28, fontWeight: 700 }}>
          0% fees. For real.
        </div>
      </div>
    ),
    { ...size },
  );
}
