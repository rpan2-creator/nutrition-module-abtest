"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/* ════════════════════════════════════════════════════════════════
   Shared pieces for the v5 tasks: drag-and-drop with real food art,
   a plate that fills up, meters and the cast of characters.
   ════════════════════════════════════════════════════════════════ */

export const ART = {
  jamie: {
    tired: "/art/jamie-tired.webp",
    focused: "/art/jamie-focused.webp",
    run: "/art/jamie-run.webp",
    exhausted: "/art/jamie-exhausted.webp",
    sleep: "/art/jamie-sleep.webp",
    full: "/art/jamie-full.webp",
  },
  alex: "/art/p-alex.webp",
  maya: "/art/p-maya.webp",
  riley: "/art/p-riley.webp",
  lee: "/art/p-lee.webp",
  sam: "/art/p-sam.webp",
  jess: "/art/p-jess.webp",
  body: "/art/body.webp",
  tray: "/art/tray.webp",
  plate: "/food/plate.webp",
};

export const F = (id: string) => `/food/${id}.webp`;

/**
 * Drag a food card onto a drop zone (mouse or touch), or tap a card and then
 * tap a zone. A picture of the food follows the pointer while dragging.
 */
export function useDrag(disabled = false) {
  const zones = useRef<Record<string, HTMLElement | null>>({});
  const press = useRef<{ key: string; img: string; x: number; y: number; dragging: boolean; drop: (z: string) => void } | null>(null);
  const [ghost, setGhost] = useState<{ img: string; text?: string; x: number; y: number } | null>(null);
  const [hot, setHot] = useState<string | null>(null);
  const [selected, setSelected] = useState<{ key: string; drop: (z: string) => void } | null>(null);

  const zoneAt = (x: number, y: number) => {
    for (const [id, el] of Object.entries(zones.current)) {
      if (!el) continue;
      const b = el.getBoundingClientRect();
      if (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom) return id;
    }
    return null;
  };

  /** Props for a draggable card. */
  const card = (key: string, img: string, drop: (zone: string) => void, text?: string) => ({
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (disabled) return;
      press.current = { key, img, x: e.clientX, y: e.clientY, dragging: false, drop };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const p = press.current;
      if (!p || p.key !== key) return;
      if (!p.dragging && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 7) return;
      p.dragging = true;
      setGhost({ img, text, x: e.clientX, y: e.clientY });
      setHot(zoneAt(e.clientX, e.clientY));
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
      const p = press.current;
      press.current = null;
      setGhost(null);
      setHot(null);
      if (!p || disabled) return;
      if (p.dragging) {
        const z = zoneAt(e.clientX, e.clientY);
        if (z) p.drop(z);
        setSelected(null);
      } else setSelected((s) => (s?.key === key ? null : { key, drop }));
    },
    onPointerCancel: () => {
      press.current = null;
      setGhost(null);
      setHot(null);
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (disabled) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setSelected((s) => (s?.key === key ? null : { key, drop }));
      }
    },
    "aria-pressed": selected?.key === key,
    style: { touchAction: "none" as const },
  });

  /** Props for a drop zone. */
  const zone = (id: string) => ({
    ref: (el: HTMLElement | null) => {
      zones.current[id] = el;
    },
    onClick: () => {
      if (selected && !disabled) {
        selected.drop(id);
        setSelected(null);
      }
    },
    "data-hot": hot === id || undefined,
    "data-zone": id,
  });

  const ghostEl = ghost ? (
    !ghost.img ? (
      <span className="pointer-events-none fixed z-[70] -translate-x-1/2 -translate-y-1/2 rotate-6 rounded-full bg-ink px-4 py-2 font-display text-[18px] font-extrabold text-white shadow-xl" style={{ left: ghost.x, top: ghost.y }}>
        {ghost.text}
      </span>
    ) : (
    <img src={ghost.img} alt="" className="illus pointer-events-none fixed z-[70] h-20 w-20 -translate-x-1/2 -translate-y-1/2 rotate-6 drop-shadow-[0_14px_14px_rgba(17,0,0,.35)]" style={{ left: ghost.x, top: ghost.y }} />
    )
  ) : null;

  return { card, zone, hot, selected: selected?.key ?? null, ghostEl, clear: () => setSelected(null) };
}

/** A food card on a shelf. */
export function FoodCard({
  img,
  label,
  sub,
  active,
  used,
  disabled,
  className = "",
  ...rest
}: {
  img: string;
  label: string;
  sub?: string;
  active?: boolean;
  used?: boolean;
  disabled?: boolean;
  className?: string;
} & React.HTMLAttributes<HTMLButtonElement>) {
  return (
    <motion.button
      type="button"
      whileHover={disabled ? undefined : { y: -4, rotate: -1.5 }}
      whileTap={disabled ? undefined : { scale: 0.95 }}
      disabled={disabled}
      className={`group relative flex select-none flex-col items-center rounded-[20px] border-2 bg-tray px-2 pb-2 pt-1.5 text-center transition-[border-color,box-shadow,opacity] ${
        active ? "border-ink shadow-[0_10px_24px_-14px_rgba(17,0,0,.6)]" : "border-transparent shadow-[0_4px_14px_-10px_rgba(17,0,0,.45)] hover:border-ink/20"
      } ${used ? "opacity-45" : ""} ${disabled ? "cursor-default" : "cursor-grab active:cursor-grabbing"} ${className}`}
      {...(rest as object)}
    >
      <img src={img} alt="" draggable={false} className="illus pointer-events-none h-16 w-16 object-contain transition-transform duration-300 group-hover:scale-110 sm:h-[72px] sm:w-[72px]" />
      <span className="mt-1 text-[12.5px] font-semibold leading-tight">{label}</span>
      {sub && <span className="text-[11px] leading-tight text-muted">{sub}</span>}
    </motion.button>
  );
}

/** A plate that foods drop onto. Items are placed around the plate in fixed spots. */
const SPOTS: [number, number, number][] = [
  [30, 34, 0],
  [66, 32, 8],
  [48, 62, -6],
  [22, 62, 5],
  [74, 62, -4],
  [48, 22, 3],
  [50, 44, 0],
];
export function PlateScene({ items, size = 300, label, children }: { items: { key: string; img: string; scale?: number }[]; size?: number; label?: string; children?: React.ReactNode }) {
  return (
    <div className="relative mx-auto" style={{ width: size, height: size * 0.78 }}>
      <img src={ART.plate} alt="" className="illus absolute inset-x-0 bottom-0 w-full" />
      <AnimatePresence>
        {items.slice(0, SPOTS.length).map((it, i) => {
          const [x, y, r] = SPOTS[i];
          const s = (it.scale ?? 1) * size * 0.3;
          return (
            <motion.img
              key={it.key}
              src={it.img}
              alt=""
              className="illus absolute object-contain drop-shadow-[0_6px_6px_rgba(17,0,0,.18)]"
              style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, marginLeft: -s / 2, marginTop: -s / 2 }}
              initial={{ y: -90, opacity: 0, scale: 0.5, rotate: r - 20 }}
              animate={{ y: 0, opacity: 1, scale: 1, rotate: r }}
              exit={{ y: -50, opacity: 0, scale: 0.6, transition: { duration: 0.2 } }}
              transition={{ type: "spring", stiffness: 240, damping: 15 }}
            />
          );
        })}
      </AnimatePresence>
      {label && <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-tray px-3 py-1 text-[12.5px] font-semibold shadow-sm">{label}</span>}
      {children}
    </div>
  );
}

/** A horizontal meter that fills with a spring. */
export function Meter({ label, value, max = 100, color, unit = "", target, hide }: { label: string; value: number; max?: number; color: string; unit?: string; target?: number; hide?: boolean }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div>
      <div className="flex items-baseline justify-between text-[12.5px] font-semibold">
        <span>{label}</span>
        {!hide && (
          <span className="tabular-nums text-muted">
            {Math.round(value)}
            {unit}
          </span>
        )}
      </div>
      <div className="relative mt-1 h-3 overflow-hidden rounded-full bg-cream-2">
        <motion.div className="h-full rounded-full" style={{ background: color }} animate={{ width: `${pct}%` }} transition={{ type: "spring", stiffness: 110, damping: 16 }} />
        {target !== undefined && <span className="absolute inset-y-0 w-0.5 bg-ink/60" style={{ left: `${(target / max) * 100}%` }} aria-hidden />}
      </div>
    </div>
  );
}

/** Little ✓ / ✗ badge that pops in on reveal. */
export function Mark({ ok, className = "" }: { ok: boolean; className?: string }) {
  return (
    <motion.span
      initial={{ scale: 0, rotate: -60 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 380, damping: 14 }}
      className={`grid h-6 w-6 place-items-center rounded-full text-[12px] font-bold text-white shadow ${ok ? "bg-ok" : "bg-wrong"} ${className}`}
      aria-label={ok ? "correct" : "not right"}
    >
      {ok ? "✓" : "✗"}
    </motion.span>
  );
}

/** A stepper: − value + */
export function Stepper({ value, min = 0, max = 3, onChange, disabled, unitImg, label }: { value: number; min?: number; max?: number; onChange: (n: number) => void; disabled?: boolean; unitImg?: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label={`Less ${label}`} disabled={disabled || value <= min} onClick={() => onChange(value - 1)} className="grid h-8 w-8 place-items-center rounded-full border border-line bg-tray text-[18px] font-bold transition-[border-color,transform] hover:border-ink active:scale-90 disabled:opacity-35">
        −
      </button>
      <span className="flex min-w-[64px] items-center justify-center gap-0.5" aria-live="polite">
        {unitImg
          ? Array.from({ length: Math.max(value, 0) }).map((_, i) => <motion.img key={i} src={unitImg} alt="" className="illus h-7 w-7" initial={{ scale: 0 }} animate={{ scale: 1 }} />)
          : null}
        {(!unitImg || value === 0) && <span className="text-[15px] font-semibold tabular-nums">{value}</span>}
      </span>
      <button type="button" aria-label={`More ${label}`} disabled={disabled || value >= max} onClick={() => onChange(value + 1)} className="grid h-8 w-8 place-items-center rounded-full border border-line bg-tray text-[18px] font-bold transition-[border-color,transform] hover:border-ink active:scale-90 disabled:opacity-35">
        +
      </button>
    </div>
  );
}
