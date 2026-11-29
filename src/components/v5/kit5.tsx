"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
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
 * Drag a food card onto a drop zone (mouse, pen or touch), or tap a card and
 * then tap a zone (also Enter/Space from the keyboard).
 * - The floating picture lives in a portal on <body>, so transformed parents
 *   (slide animations) can't push it off the pointer.
 * - The zone under the pointer is the TOP-MOST element with data-zone, so
 *   nested zones resolve correctly; rects are read live on every move.
 * - Window-level listeners: a card that re-renders mid-drag can't lose it.
 * - Edge auto-scroll, snap-back when dropped on nothing, a soft "land" on a zone.
 */
type Press = { key: string; img: string; text?: string; x: number; y: number; ox: number; oy: number; touch: boolean; dragging: boolean; drop: (z: string) => void };
export function useDrag(disabled = false) {
  const zones = useRef<Record<string, HTMLElement | null>>({});
  const press = useRef<Press | null>(null);
  const ghostRef = useRef<HTMLDivElement | null>(null);
  const pos = useRef({ x: 0, y: 0 });
  const raf = useRef(0);
  const hotRef = useRef<string | null>(null);
  const [ghost, setGhost] = useState<{ img: string; text?: string } | null>(null);
  const [hot, setHotState] = useState<string | null>(null);
  const [selected, setSelected] = useState<{ key: string; drop: (z: string) => void } | null>(null);
  const setHot = (z: string | null) => {
    if (hotRef.current !== z) {
      hotRef.current = z;
      setHotState(z);
    }
  };

  const zoneAt = (x: number, y: number) => {
    if (typeof document === "undefined") return null;
    for (const el of document.elementsFromPoint(x, y)) {
      const id = (el as HTMLElement).closest?.("[data-zone]")?.getAttribute("data-zone");
      if (id && zones.current[id]) return id;
    }
    return null;
  };

  const paint = () => {
    raf.current = 0;
    const p = press.current;
    const g = ghostRef.current;
    if (!p || !p.dragging) return;
    const { x, y } = pos.current;
    if (g) g.style.transform = `translate3d(${x}px, ${y - (p.touch ? 46 : 0)}px, 0) translate(-50%, -50%) rotate(5deg) scale(1.06)`;
    // edge auto-scroll
    const edge = 90;
    const vy = y < edge ? -(edge - y) / 5 : y > window.innerHeight - edge ? (y - (window.innerHeight - edge)) / 5 : 0;
    if (vy) window.scrollBy(0, vy);
    setHot(zoneAt(x, y - (p.touch ? 46 : 0)));
    if (vy) raf.current = requestAnimationFrame(paint);
  };

  const end = (e: PointerEvent | null, cancelled: boolean) => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    const p = press.current;
    press.current = null;
    if (!p) return;
    if (!p.dragging) {
      setHot(null);
      if (!cancelled && !disabled) setSelected((s) => (s?.key === p.key ? null : { key: p.key, drop: p.drop }));
      return;
    }
    const y = (e?.clientY ?? 0) - (p.touch ? 46 : 0);
    const z = !cancelled && e ? zoneAt(e.clientX, y) : null;
    setHot(null);
    setSelected(null);
    const g = ghostRef.current;
    if (z) {
      p.drop(z);
      try {
        navigator.vibrate?.(8);
      } catch {}
      if (g) {
        const a = g.animate([{ opacity: 1 }, { opacity: 0, transform: `${g.style.transform} scale(.6)` }], { duration: 160, easing: "ease-in" });
        a.onfinish = () => setGhost(null);
      } else setGhost(null);
    } else if (g) {
      // fly home
      const a = g.animate([{ transform: g.style.transform }, { transform: `translate3d(${p.ox}px, ${p.oy}px, 0) translate(-50%, -50%) rotate(0deg) scale(.9)`, opacity: 0.2 }], { duration: 260, easing: "cubic-bezier(.3,.7,.2,1)" });
      a.onfinish = () => setGhost(null);
    } else setGhost(null);
  };
  function onMove(e: PointerEvent) {
    const p = press.current;
    if (!p) return;
    pos.current = { x: e.clientX, y: e.clientY };
    if (!p.dragging) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6) return;
      p.dragging = true;
      setSelected(null);
      setGhost({ img: p.img, text: p.text });
    }
    e.preventDefault();
    if (!raf.current) raf.current = requestAnimationFrame(paint);
  }
  function onUp(e: PointerEvent) {
    end(e, false);
  }
  function onCancel() {
    end(null, true);
  }

  /** Props for a draggable card. */
  const card = (key: string, img: string, drop: (zone: string) => void, text?: string) => ({
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (disabled || e.button > 0) return;
      const r = e.currentTarget.getBoundingClientRect();
      press.current = { key, img, text, x: e.clientX, y: e.clientY, ox: r.left + r.width / 2, oy: r.top + r.height / 2, touch: e.pointerType === "touch", dragging: false, drop };
      pos.current = { x: e.clientX, y: e.clientY };
      window.addEventListener("pointermove", onMove, { passive: false });
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (disabled) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setSelected((s) => (s?.key === key ? null : { key, drop }));
      } else if (e.key === "Escape") setSelected(null);
    },
    onDragStart: (e: React.DragEvent) => e.preventDefault(),
    "aria-pressed": selected?.key === key,
    "data-picked": selected?.key === key || undefined,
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
        try {
          navigator.vibrate?.(8);
        } catch {}
      }
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if ((e.key === "Enter" || e.key === " ") && selected && !disabled) {
        e.preventDefault();
        selected.drop(id);
        setSelected(null);
      }
    },
    tabIndex: selected ? 0 : undefined,
    "data-hot": hot === id || undefined,
    "data-armed": (selected && !disabled) || undefined,
    "data-zone": id,
  });

  const ghostEl =
    ghost && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={(el) => {
              ghostRef.current = el;
              const p = press.current;
              if (el && p) el.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y - (p.touch ? 46 : 0)}px, 0) translate(-50%, -50%) rotate(5deg) scale(1.06)`;
            }}
            className="pointer-events-none fixed left-0 top-0 z-[90] will-change-transform"
            aria-hidden
          >
            {!ghost.img ? (
              <span className="block whitespace-nowrap rounded-full bg-ink px-4 py-2 font-display text-[18px] font-extrabold text-white shadow-xl">{ghost.text}</span>
            ) : (
              <img src={ghost.img} alt="" className="illus h-24 w-24 object-contain drop-shadow-[0_18px_16px_rgba(17,0,0,.32)]" />
            )}
          </div>,
          document.body,
        )
      : null;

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
