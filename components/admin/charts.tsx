"use client";

import { useId, useMemo, useRef, useState } from "react";

/**
 * Hand-rolled SVG charts for the SHIELD dashboard — no chart lib.
 * Palette validated with the dataviz six-checks against the admin surface
 * (#171716, dark mode): slot-1 #2e955a (grove), slot-2 #3d7dd9, slot-3 #b87d19.
 * Single-series charts: the title names the series (no legend box); values are
 * revealed on hover (crosshair + tooltip); text wears ink tokens, never the
 * series color.
 */

export const CHART_GROVE = "#2e955a";

export interface TimePoint {
  day: number; // UTC midnight ms
  value: number;
}

function fmtDay(ms: number): string {
  return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatValue(v: number, unit: "number" | "money"): string {
  if (unit === "money") {
    return v.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: v % 1 ? 2 : 0,
    });
  }
  return v.toLocaleString();
}

export function TimeSeriesChart({
  points,
  color = CHART_GROVE,
  unit = "number",
  height = 180,
  emptyLabel = "No activity in this period yet.",
}: {
  points: TimePoint[];
  color?: string;
  /** Serializable formatter choice — this component renders on the client. */
  unit?: "number" | "money";
  height?: number;
  emptyLabel?: string;
}) {
  const format = (v: number) => formatValue(v, unit);
  const clipId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const W = 640;
  const H = height;
  const PAD = { top: 10, right: 8, bottom: 22, left: 8 };
  const iw = W - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;

  const { path, area, coords, max, hasData } = useMemo(() => {
    const max = Math.max(...points.map((p) => p.value), 0);
    const hasData = points.some((p) => p.value > 0);
    const scale = max > 0 ? max : 1;
    const coords = points.map((p, i) => ({
      x: PAD.left + (points.length === 1 ? iw / 2 : (i / (points.length - 1)) * iw),
      y: PAD.top + ih - (p.value / scale) * ih,
      ...p,
    }));
    const path = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
    const area = `${path} L${(PAD.left + iw).toFixed(1)},${PAD.top + ih} L${PAD.left},${PAD.top + ih} Z`;
    return { path, area, coords, max, hasData };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, ih, iw]);

  if (!points.length || !hasData) {
    return (
      <div
        className="grid place-items-center rounded-xl border border-dashed border-line text-[0.8rem] text-ink-faint"
        style={{ height }}
      >
        {emptyLabel}
      </div>
    );
  }

  const active = hover != null ? coords[hover] : null;

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    let best = 0;
    let bestDist = Infinity;
    coords.forEach((c, i) => {
      const d = Math.abs(c.x - x);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    setHover(best);
  }

  return (
    <div ref={wrapRef} className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full touch-none"
        role="img"
        aria-label={`Time series, last ${points.length} days, peak ${format(max)}`}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {/* Recessive grid: three horizontal rules */}
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1={PAD.left}
            x2={PAD.left + iw}
            y1={PAD.top + ih * f}
            y2={PAD.top + ih * f}
            stroke="rgba(255,255,255,0.05)"
          />
        ))}
        <clipPath id={clipId}>
          <rect x={PAD.left} y={PAD.top} width={iw} height={ih} />
        </clipPath>
        <path d={area} fill={color} opacity={0.12} clipPath={`url(#${clipId})`} />
        <path d={path} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
        {/* Baseline */}
        <line
          x1={PAD.left}
          x2={PAD.left + iw}
          y1={PAD.top + ih}
          y2={PAD.top + ih}
          stroke="rgba(255,255,255,0.14)"
        />
        {/* First/last date labels — selective, not every point */}
        <text x={PAD.left} y={H - 6} fill="#6a685f" fontSize={10} fontFamily="var(--font-mono)">
          {fmtDay(points[0].day)}
        </text>
        <text
          x={PAD.left + iw}
          y={H - 6}
          fill="#6a685f"
          fontSize={10}
          textAnchor="end"
          fontFamily="var(--font-mono)"
        >
          {fmtDay(points[points.length - 1].day)}
        </text>
        {/* Hover crosshair + marker */}
        {active && (
          <g>
            <line
              x1={active.x}
              x2={active.x}
              y1={PAD.top}
              y2={PAD.top + ih}
              stroke="rgba(255,255,255,0.18)"
            />
            <circle cx={active.x} cy={active.y} r={4.5} fill={color} stroke="#171716" strokeWidth={2} />
          </g>
        )}
      </svg>
      {active && (
        <div
          className="pointer-events-none absolute -top-1 z-10 -translate-x-1/2 rounded-lg border border-line bg-surface-raised px-2.5 py-1.5 text-center shadow-xl shadow-black/40"
          style={{ left: `${(active.x / W) * 100}%` }}
        >
          <p className="whitespace-nowrap font-mono text-[0.6rem] uppercase tracking-[0.08em] text-ink-faint">
            {fmtDay(active.day)}
          </p>
          <p className="text-[0.82rem] font-semibold text-ink tabular-nums">{format(active.value)}</p>
        </div>
      )}
    </div>
  );
}

/**
 * Horizontal bar breakdown — nominal categories, so every bar wears slot-1
 * (identity is carried by the row label, not hue). 4px rounded data-end,
 * baseline-anchored, direct value labels in ink.
 */
export function BarBreakdown({
  rows,
  color = CHART_GROVE,
}: {
  rows: { label: string; value: number }[];
  color?: string;
}) {
  const max = Math.max(...rows.map((r) => r.value), 0);
  if (max === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-[0.8rem] text-ink-faint">
        Nothing to break down yet.
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[7rem_minmax(0,1fr)_3rem] items-center gap-3">
          <span className="truncate text-[0.8rem] text-ink-muted">{r.label}</span>
          <span className="h-4 overflow-hidden rounded-[4px] bg-surface-hover">
            <span
              className="block h-full rounded-r-[4px]"
              style={{ width: `${(r.value / max) * 100}%`, background: color, minWidth: r.value > 0 ? 4 : 0 }}
            />
          </span>
          <span className="text-right text-[0.82rem] font-semibold text-ink tabular-nums">
            {r.value.toLocaleString()}
          </span>
        </li>
      ))}
    </ul>
  );
}
