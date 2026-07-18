"use client";

import { useRef, useState } from "react";
import { GripVertical, ChevronUp, ChevronDown, Eye, EyeOff } from "lucide-react";
import { STOREFRONT_SECTIONS, type SectionKey } from "@/lib/storefront/sections";

const META = new Map(STOREFRONT_SECTIONS.map((s) => [s.key, s]));

export interface SectionBuilderValue {
  order: SectionKey[];
  hidden: Partial<Record<SectionKey, boolean>>;
}

/**
 * The storefront builder: reorder the movable sections (drag the handle, or use
 * the up/down buttons) and toggle each one's visibility. Fully keyboard- and
 * screen-reader-accessible — drag is an enhancement, never the only path.
 */
export function SectionBuilder({
  value,
  onChange,
}: {
  value: SectionBuilderValue;
  onChange: (next: SectionBuilderValue) => void;
}) {
  const [dragKey, setDragKey] = useState<SectionKey | null>(null);
  const [overKey, setOverKey] = useState<SectionKey | null>(null);
  const liveRef = useRef<HTMLParagraphElement>(null);

  const order = value.order;

  function announce(msg: string) {
    if (liveRef.current) liveRef.current.textContent = msg;
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= order.length || from === to) return;
    const next = [...order];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange({ ...value, order: next });
    announce(`${META.get(item)?.label} moved to position ${to + 1} of ${order.length}.`);
  }

  function reorderTo(from: SectionKey, to: SectionKey) {
    const fromIdx = order.indexOf(from);
    const toIdx = order.indexOf(to);
    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;
    move(fromIdx, toIdx);
  }

  function toggle(key: SectionKey) {
    const nowHidden = !value.hidden[key];
    onChange({ ...value, hidden: { ...value.hidden, [key]: nowHidden } });
    announce(`${META.get(key)?.label} ${nowHidden ? "hidden" : "shown"}.`);
  }

  return (
    <div className="flex flex-col gap-2.5">
      <ul className="flex flex-col gap-2">
        {order.map((key, i) => {
          const meta = META.get(key);
          if (!meta) return null;
          const isHidden = Boolean(value.hidden[key]);
          const isDragging = dragKey === key;
          const isOver = overKey === key && dragKey !== null && dragKey !== key;
          return (
            <li
              key={key}
              draggable
              onDragStart={() => setDragKey(key)}
              onDragEnter={() => setOverKey(key)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragKey) reorderTo(dragKey, key);
                setDragKey(null);
                setOverKey(null);
              }}
              onDragEnd={() => {
                setDragKey(null);
                setOverKey(null);
              }}
              className={[
                "flex items-center gap-3 rounded-xl border bg-surface px-3 py-2.5 transition-colors",
                isOver ? "border-grove-500" : "border-line",
                isDragging ? "opacity-50" : "",
                isHidden ? "opacity-70" : "",
              ].join(" ")}
            >
              <span
                className="cursor-grab touch-none text-ink-faint transition-colors hover:text-ink-muted active:cursor-grabbing"
                aria-hidden
                title="Drag to reorder"
              >
                <GripVertical size={17} />
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-[0.9rem] font-semibold text-ink">{meta.label}</p>
                <p className="truncate text-[0.76rem] text-ink-faint">{meta.description}</p>
              </div>

              {isHidden && (
                <span className="font-mono text-[0.62rem] uppercase tracking-[0.1em] text-ink-faint">
                  Hidden
                </span>
              )}

              <div className="flex items-center gap-0.5">
                <IconButton
                  label={`Move ${meta.label} up`}
                  disabled={i === 0}
                  onClick={() => move(i, i - 1)}
                >
                  <ChevronUp size={16} />
                </IconButton>
                <IconButton
                  label={`Move ${meta.label} down`}
                  disabled={i === order.length - 1}
                  onClick={() => move(i, i + 1)}
                >
                  <ChevronDown size={16} />
                </IconButton>
                <IconButton
                  label={isHidden ? `Show ${meta.label}` : `Hide ${meta.label}`}
                  onClick={() => toggle(key)}
                  active={!isHidden}
                >
                  {isHidden ? <EyeOff size={16} /> : <Eye size={16} />}
                </IconButton>
              </div>
            </li>
          );
        })}
      </ul>
      <p ref={liveRef} aria-live="polite" className="sr-only" />
    </div>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  active,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={[
        "grid h-8 w-8 place-items-center rounded-lg transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-30",
        active ? "text-grove-300 hover:text-lime" : "text-ink-muted hover:bg-line-strong/40 hover:text-ink",
      ].join(" ")}
    >
      {children}
    </button>
  );
}
