"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";

/*
  Jamie's day as a timeline you build by hand (used by the Real-life slide
  and the Plan-the-day task). No suggested times: the learner decides when.
  - Drag a card from the tray onto the day (or tap a card, then tap the day).
  - Drag a meal along the day to change its time; tap it to change or remove it.
  - Class, practice and sleep are blocked: the guide turns red and says why.
*/

export const DAY_START = 7;
export const DAY_END = 24;
const SPAN = DAY_END - DAY_START;
export const DAY_BLOCKS = [
  { from: 9, to: 12, label: "Class", kind: "class" },
  { from: 13, to: 16, label: "Class", kind: "class" },
  { from: 17, to: 19, label: "Practice", kind: "practice" },
  { from: 23, to: 24, label: "Sleep", kind: "sleep" },
] as const;
const EASE = [0.3, 0.7, 0.2, 1] as const;

export const fmtT = (t: number) => {
  const h = Math.floor(t);
  const m = Math.round((t - h) * 60);
  return `${((h + 11) % 12) + 1}:${m.toString().padStart(2, "0")} ${h < 12 || h === 24 ? "am" : "pm"}`;
};
export const X = (t: number) => ((t - DAY_START) / SPAN) * 100;

export type DayItem = { id: string; t: number; img: string | null; label: string; size: number };
export type TrayCard = { kind: string; label: string; sub?: string; img: string };

function why(t: number, items: DayItem[], self?: string) {
  if (t > 22.5) return "Too close to bedtime";
  const b = DAY_BLOCKS.find((x) => x.kind !== "sleep" && t >= x.from && t < x.to);
  if (b) return b.kind === "practice" ? "Jamie is at practice then" : "Jamie is in class then";
  if (items.some((m) => m.id !== self && Math.abs(m.t - t) < 0.75)) return "Too close to another meal";
  return null;
}

export function DayTimeline({
  items,
  tray,
  locked,
  selected,
  onSelect,
  onAdd,
  onMove,
  onRemove,
  max = 6,
  above,
  below,
  walker,
}: {
  items: DayItem[];
  tray: TrayCard[];
  locked?: boolean;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onAdd: (kind: string, t: number) => void;
  onMove: (id: string, t: number) => void;
  onRemove: (id: string) => void;
  max?: number;
  /** drawn above the track, aligned to the same time axis (curve, Jamie's moments) */
  above?: React.ReactNode;
  /** panel under the track for the selected meal */
  below?: React.ReactNode;
  walker?: React.ReactNode;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [armed, setArmed] = useState<string | null>(null); // tray card picked by tap
  const [drag, setDrag] = useState<{ kind?: string; id?: string; img: string; label: string; x: number; y: number; t: number | null; bad: string | null } | null>(null);
  const [hover, setHover] = useState<{ t: number; bad: string | null } | null>(null);
  const full = items.length >= max;

  const tAt = (clientX: number, clientY?: number) => {
    const r = track.current?.getBoundingClientRect();
    if (!r) return null;
    if (clientY !== undefined && (clientY < r.top - 50 || clientY > r.bottom + 40)) return null;
    const f = (clientX - r.left) / r.width;
    if (f < 0 || f > 1) return null;
    return Math.min(22.5, Math.max(DAY_START, Math.round((DAY_START + f * SPAN) * 2) / 2));
  };

  // pointer drag for tray cards and for meals already on the day
  const start = (e: React.PointerEvent, src: { kind?: string; id?: string; img: string; label: string }) => {
    if (locked) return;
    if (src.kind && full) return;
    e.preventDefault();
    const x0 = e.clientX;
    const y0 = e.clientY;
    let moved = false;
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      moved = true;
      const t = tAt(ev.clientX, ev.clientY);
      setDrag({ ...src, x: ev.clientX, y: ev.clientY, t, bad: t === null ? null : why(t, items, src.id) });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      setDrag(null);
      if (!moved) {
        // a tap
        if (src.kind) setArmed((a) => (a === src.kind ? null : src.kind!));
        else if (src.id) onSelect(selected === src.id ? null : src.id);
        return;
      }
      const t = tAt(ev.clientX, ev.clientY);
      if (t === null || why(t, items, src.id)) return; // dropped outside or on a blocked time: nothing changes
      if (src.kind) onAdd(src.kind, t);
      else if (src.id) onMove(src.id, t);
      try {
        navigator.vibrate?.(8);
      } catch {}
    };
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  useEffect(() => {
    if (locked) setArmed(null);
  }, [locked]);

  const guide = drag?.t != null ? { t: drag.t, bad: drag.bad } : armed && hover ? hover : null;

  return (
    <div className="select-none">
      {/* tray */}
      {!locked && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {tray.map((c) => {
            const on = armed === c.kind;
            return (
              <button
                key={c.kind}
                type="button"
                disabled={full}
                onPointerDown={(e) => start(e, { kind: c.kind, img: c.img, label: c.label })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setArmed((a) => (a === c.kind ? null : c.kind));
                  }
                }}
                style={{ touchAction: "none" }}
                aria-pressed={on}
                className={`group flex cursor-grab items-center gap-2 rounded-2xl border-2 bg-tray py-1.5 pl-1.5 pr-3.5 text-left shadow-[0_6px_16px_-12px_rgba(36,22,15,.6)] transition-[border-color,transform] duration-200 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40 ${on ? "-translate-y-1 border-ink" : "border-transparent hover:-translate-y-0.5 hover:border-ink/25"}`}
              >
                <img src={c.img} alt="" draggable={false} className="illus pointer-events-none h-10 w-10 object-contain transition-transform duration-300 group-hover:scale-105" />
                <span className="leading-tight">
                  <span className="block text-[13.5px] font-semibold">{c.label}</span>
                  {c.sub && <span className="block text-[11.5px] text-muted">{c.sub}</span>}
                </span>
              </button>
            );
          })}
          <span className="text-[12.5px] leading-snug text-muted">
            {full ? "That's the most meals for one day. Remove one to add another." : armed ? "Now tap the day where Jamie eats it." : "Drag a card onto Jamie's day, or tap a card and then tap the day."}
          </span>
        </div>
      )}

      <div className="rounded-[24px] bg-cream-2 p-3 sm:p-4">
        <div className="relative">
          {above}
          {/* the day */}
          <div
            ref={track}
            className={`relative mt-1 h-[104px] rounded-2xl bg-tray ${armed && !locked ? "cursor-pointer ring-2 ring-dashed ring-ink/30" : ""}`}
            style={{ touchAction: armed ? "none" : "pan-y" }}
            onPointerMove={(e) => {
              if (!armed) return;
              const t = tAt(e.clientX);
              setHover(t === null ? null : { t, bad: why(t, items) });
            }}
            onPointerLeave={() => setHover(null)}
            onClick={(e) => {
              if (!armed || locked) {
                if (e.target === e.currentTarget) onSelect(null);
                return;
              }
              const t = tAt(e.clientX);
              if (t === null || why(t, items)) return;
              onAdd(armed, t);
              setArmed(null);
              setHover(null);
            }}
          >
            {DAY_BLOCKS.map((b) => (
              <div
                key={b.from}
                className={`pointer-events-none absolute inset-y-1.5 rounded-xl ${b.kind === "practice" ? "bg-red/10" : b.kind === "sleep" ? "bg-night/15" : "bg-ink/[.05]"}`}
                style={{ left: `${X(b.from)}%`, width: `${((b.to - b.from) / SPAN) * 100}%` }}
              >
                <span className={`absolute inset-x-0 top-1 truncate text-center text-[10.5px] font-semibold ${b.kind === "practice" ? "text-red-2" : "text-ink/55"}`}><span className="sm:hidden">{b.kind === "practice" ? "Prac." : b.kind === "sleep" ? "Zz" : b.label}</span><span className="hidden sm:inline">{b.kind === "sleep" ? "Sleep" : b.label}</span></span>
              </div>
            ))}
            {items.length === 0 && !drag && (
              <p className="pointer-events-none absolute inset-0 grid place-items-center text-[13px] text-muted">Jamie hasn&rsquo;t eaten anything yet. Add a meal.</p>
            )}
            {/* meals */}
            {items.map((m) => {
              const sel = selected === m.id && !locked;
              const s = m.size;
              return (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: -14, scale: 0.8 }}
                  animate={{ opacity: drag?.id === m.id ? 0.25 : 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.35, ease: EASE }}
                  className="absolute bottom-2"
                  style={{ left: `calc(${X(m.t)}% - ${s / 2}px)`, transition: "left .35s cubic-bezier(.3,.7,.2,1)" }}
                >
                  <span className="pointer-events-none absolute -top-[18px] left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold tabular-nums">{fmtT(m.t)}</span>
                  <button
                    type="button"
                    onPointerDown={(e) => start(e, { id: m.id, img: m.img ?? "", label: m.label })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelect(sel ? null : m.id);
                      }
                    }}
                    style={{ touchAction: "none", width: s, height: s }}
                    aria-label={`${m.label} at ${fmtT(m.t)}. Drag to move, tap to change.`}
                    className={`relative grid place-items-center rounded-full bg-cream-2 shadow-[0_8px_18px_-8px_rgba(46,27,18,.6)] transition-[box-shadow] ${locked ? "cursor-default" : "cursor-grab active:cursor-grabbing"} ${sel ? "ring-[3px] ring-ink" : !m.img ? "ring-2 ring-dashed ring-red" : "ring-1 ring-line"}`}
                  >
                    {m.img ? <img src={m.img} alt="" draggable={false} className="illus pointer-events-none h-full w-full rounded-full object-contain p-0.5" /> : <span className="text-[18px] font-bold text-red">?</span>}
                  </button>
                  {!locked && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemove(m.id);
                      }}
                      aria-label={`Remove ${m.label} at ${fmtT(m.t)}`}
                      className="absolute -right-2 -top-1 grid h-5 w-5 place-items-center rounded-full border border-line bg-tray text-[11px] font-bold text-muted shadow-sm transition-colors hover:border-red hover:text-red"
                    >
                      ×
                    </button>
                  )}
                </motion.div>
              );
            })}
            {/* where it will land */}
            <AnimatePresence>
              {guide && (
                <motion.div key="guide" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-y-0 z-10 -translate-x-1/2" style={{ left: `${X(guide.t)}%` }}>
                  <div className={`absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 ${guide.bad ? "bg-red" : "bg-ink"}`} />
                  <span className={`absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-semibold text-white shadow ${guide.bad ? "bg-red" : "bg-ink"}`}>{guide.bad ?? fmtT(guide.t)}</span>
                </motion.div>
              )}
            </AnimatePresence>
            {walker}
          </div>
          <div className="relative mt-1 h-4 text-[10.5px] tabular-nums text-muted">
            {[7, 9, 11, 13, 15, 17, 19, 21, 23].map((h) => (
              <span key={h} className="absolute -translate-x-1/2" style={{ left: `${X(h)}%` }}>
                {((h + 11) % 12) + 1}
                {h === 7 ? "am" : h === 13 ? "pm" : ""}
              </span>
            ))}
          </div>
        </div>
        {below}
      </div>

      {/* the card under the pointer while dragging */}
      {drag &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="pointer-events-none fixed left-0 top-0 z-[90]" style={{ transform: `translate3d(${drag.x}px, ${drag.y - 30}px, 0) translate(-50%, -50%)` }}>
            <div className={`grid h-14 w-14 place-items-center rounded-full bg-tray shadow-xl ring-2 ${drag.bad ? "ring-red" : "ring-ink"}`}>
              {drag.img ? <img src={drag.img} alt="" className="illus h-12 w-12 object-contain" /> : <span className="text-[20px] font-bold">+</span>}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
