"use client";

import { coachSay } from "@/lib/coach";
import { GATE_NUDGE_MS, SLIDE_LINES } from "@/content/coach";
import { stopSpeaking } from "@/lib/voice";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MACRO, Macro } from "@/content/kcs";
import { track } from "@/lib/track";

export function RoleChip({ role, size = "md" }: { role: Macro; size?: "sm" | "md" }) {
  return (
    <span
      className={`inline-flex items-center rounded-full font-semibold text-white ${size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-[12.5px]"}`}
      style={{ background: MACRO[role].color }}
    >
      {MACRO[role].label}
    </span>
  );
}

export function Illus({ src, className = "", bob = false, delay = 0 }: { src: string; className?: string; bob?: boolean; delay?: number }) {
  return (
    <div className={bob ? "bob" : ""} style={bob ? { animationDelay: `${-delay}s` } : undefined}>
      <img src={src} alt="" className={`illus ${className}`} />
    </div>
  );
}

/** A defined term, shown the first time a concept appears. */
export function Term({ word, children }: { word: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-tray p-4">
      <p className="text-[12px] font-semibold text-red">Key term</p>
      <p className="font-display mt-1 text-[22px] font-bold leading-tight">{word}</p>
      <p className="mt-1 text-[15px] leading-relaxed text-muted">{children}</p>
    </div>
  );
}

export function Note({ children, tone = "info" }: { children: React.ReactNode; tone?: "info" | "warn" }) {
  return (
    <div className={`rounded-2xl p-4 text-[15px] leading-relaxed ${tone === "warn" ? "bg-wrong-tint" : "bg-cream-2"}`}>{children}</div>
  );
}

export interface Slide {
  title: string;
  body: React.ReactNode;
  /** A picture, or an interactive piece that calls `done` once the learner has used it. */
  visual?: React.ReactNode | ((done: () => void) => React.ReactNode);
  /** Put the visual full-width under the text (for interactive visuals like the card wheel). */
  wide?: boolean;
  /** Top-align the text and visual columns (for visuals that grow, like cards that open). */
  top?: boolean;
  /** When set, Next stays locked until the visual calls `done`; the text tells the learner what to do. */
  gate?: string;
}

/**
 * The "Learn" phase: a short sequence of illustrated concept slides.
 * Learners move at their own pace; reaching the last slide unlocks "Try it".
 */
export function LearnSlides({ id, slides, onDone, open = false }: { id: string; slides: Slide[]; onDone: () => void; open?: boolean }) {
  const [i, setI] = useState(0);
  const [cleared, setCleared] = useState<Record<number, boolean>>({});
  const seen = useRef(new Set<number>([0]));
  const enteredAt = useRef(performance.now());

  useEffect(() => {
    if (i === slides.length - 1) onDone();
  }, [i, slides.length, onDone]);

  // Bo points to what matters on this slide (slide 0 has the lesson intro)
  useEffect(() => {
    const line = SLIDE_LINES[`${id}:${i}`];
    if (!line) return;
    // slide 0 waits for the lesson's opening line first
    const t = setTimeout(() => coachSay({ id: `slide-${id}-${i}`, text: line.text, target: line.target, mood: "neutral", gesture: "point" }), i === 0 ? 4200 : 500);
    return () => clearTimeout(t);
  }, [id, i]);

  // on a locked slide, a nudge after a few seconds if the learner hasn't started
  const gate = slides[i].gate;
  const isCleared = !!cleared[i];
  // if the learner hasn't done anything for a while on a locked slide, Bo offers a nudge (once)
  useEffect(() => {
    if (!gate || isCleared || open) return;
    let last = performance.now();
    let said = false;
    const act = () => (last = performance.now());
    window.addEventListener("pointerdown", act, { passive: true });
    window.addEventListener("keydown", act);
    const t = setInterval(() => {
      if (said || performance.now() - last < GATE_NUDGE_MS) return;
      said = true;
      const l = SLIDE_LINES[`${id}:${i}`];
      coachSay({ id: `nudge-${id}-${i}`, text: l?.nudge ?? `${gate}.`, mood: "think", gesture: "think", target: l?.target });
    }, 1500);
    return () => {
      clearInterval(t);
      window.removeEventListener("pointerdown", act);
      window.removeEventListener("keydown", act);
    };
  }, [gate, isCleared, open, i, id]);

  // once the gate opens, say so and make Next pulse
  const wasLocked = useRef(false);
  const [nudge, setNudge] = useState(false);
  useEffect(() => {
    if (!gate || open) return;
    if (!isCleared) wasLocked.current = true;
    else if (wasLocked.current) {
      wasLocked.current = false;
      const dl = SLIDE_LINES[`${id}:${i}`]?.done;
      coachSay(dl ? { id: `done-${id}-${i}`, text: dl, mood: "happy", gesture: "nod", target: "[data-next-slide]" } : { id: "gate-open", text: "Nice. Press Next when you're ready.", mood: "happy", gesture: "nod", target: "[data-next-slide]" });
      setNudge(true);
      const t = setTimeout(() => setNudge(false), 1600);
      return () => clearTimeout(t);
    }
  }, [gate, isCleared, open, id, i]);

  function go(n: number) {
    stopSpeaking();
    track({ phase: "learn", screen: id, event_type: "click", item_id: `${id}-slide-${i + 1}`, duration_ms: performance.now() - enteredAt.current, meta: { action: n > i ? "next" : "back", to: n + 1 } });
    enteredAt.current = performance.now();
    seen.current.add(n);
    setI(n);
  }

  const s = slides[i];
  const locked = !!s.gate && !cleared[i] && !open;
  const clear = (k: number) => () => setCleared((c) => (c[k] ? c : { ...c, [k]: true }));
  const visual = typeof s.visual === "function" ? s.visual(clear(i)) : s.visual;
  return (
    <div>
      <div className="relative min-h-[420px] overflow-hidden rounded-[32px] bg-tray">
        <div data-bo-spot={`slide-${id}-${i}`} className="pointer-events-none absolute right-6 top-6 hidden h-[118px] w-[330px] xl:block" aria-hidden />
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={i}
            initial={{ opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -28 }}
            transition={{ duration: 0.45, ease: [0.3, 0.7, 0.2, 1] }}
            className={`grid gap-8 p-6 sm:p-10 ${s.wide ? "" : `lg:grid-cols-[1.05fr_1fr] ${s.top ? "lg:items-start" : "lg:items-center"}`}`}
          >
            <div className={s.wide ? "" : ""}>
              <div className={`flex items-start justify-between gap-4 ${s.wide ? "xl:min-h-[124px] xl:pr-[300px]" : ""}`}>
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-muted">
                    Learn · {i + 1} of {slides.length}
                  </p>
                  <h3 className="font-display mt-2 text-[clamp(26px,3.2vw,38px)] font-bold leading-[1.02]">{s.title}</h3>
                </div>
              </div>
              <div className={`mt-4 grid gap-4 text-[16.5px] leading-relaxed ${s.wide ? "max-w-3xl" : ""}`}>{s.body}</div>
            </div>
            {visual && <div className={s.wide ? "min-w-0" : `flex justify-center xl:pt-[120px] ${s.top ? "items-start" : "items-center"}`}>{visual}</div>}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <button
          onClick={() => go(i - 1)}
          disabled={i === 0}
          className="rounded-full border border-line bg-tray px-4 py-2 text-[14px] font-medium transition-colors hover:border-ink disabled:opacity-40 disabled:hover:border-line"
        >
          Previous
        </button>
        <div className="flex gap-1.5" aria-hidden>
          {slides.map((_, k) => (
            <span key={k} className={`h-1.5 rounded-full transition-all duration-300 ${k === i ? "w-7 bg-red" : seen.current.has(k) ? "w-1.5 bg-ink/50" : "w-1.5 bg-line"}`} />
          ))}
        </div>
        <div className="flex items-center gap-3">
          {locked && (
            <span className="hidden items-center gap-1.5 text-[13px] text-muted sm:inline-flex">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red" aria-hidden />
              {s.gate}
            </span>
          )}
          <button
            data-next-slide
            onClick={() => go(i + 1)}
            disabled={i === slides.length - 1 || locked}
            className={`rounded-full bg-ink px-4 py-2 text-[14px] font-semibold text-white transition-[background-color,transform] hover:bg-red active:scale-95 disabled:cursor-not-allowed disabled:hover:bg-line ${nudge ? "nudge" : ""} ${i === slides.length - 1 ? "invisible" : "disabled:bg-line disabled:text-muted"}`}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

/** Horizontal macro bars for a food (grams). */
export function MacroBars({ carb, protein, fat, fiber, max = 45, highlight }: { carb: number; protein: number; fat: number; fiber?: number; max?: number; highlight?: Macro }) {
  const rows: [Macro, number][] = [
    ["carb", carb],
    ["protein", protein],
    ["fat", fat],
  ];
  if (fiber !== undefined) rows.push(["fiber", fiber]);
  return (
    <div className="grid gap-1.5">
      {rows.map(([m, g]) => (
        <div key={m} className={`grid grid-cols-[78px_1fr_42px] items-center gap-2 text-[12px] ${highlight && highlight !== m ? "opacity-45" : ""}`}>
          <span className="font-medium">{MACRO[m].label}</span>
          <span className="h-2 overflow-hidden rounded-full bg-cream-2">
            <motion.span className="block h-full rounded-full" style={{ background: MACRO[m].color }} initial={{ width: 0 }} animate={{ width: `${Math.min(100, (g / max) * 100)}%` }} transition={{ duration: 0.6, delay: 0.25 }} />
          </span>
          <span className="text-right tabular-nums">{g} g</span>
        </div>
      ))}
    </div>
  );
}

/** Shows step A; once it reports done, reveals step B. B's completion completes the whole sequence. */
export function Sequence({ first, second, onDone }: { first: (done: () => void) => React.ReactNode; second: (done: () => void) => React.ReactNode; onDone: () => void }) {
  const [a, setA] = useState(false);
  const markA = useRef(() => setA(true)).current;
  const secondRef = useRef<HTMLDivElement>(null);
  // The "Why it works" box sits right under the feedback; bring it into view when it appears.
  useEffect(() => {
    if (!a) return;
    const t = setTimeout(() => secondRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 250);
    return () => clearTimeout(t);
  }, [a]);
  return (
    <div className="grid gap-5">
      {first(markA)}
      {a && (
        <motion.div ref={secondRef} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="scroll-mb-24">
          {second(onDone)}
        </motion.div>
      )}
    </div>
  );
}

/** Completes immediately (for screens with nothing to do). */
export function AutoDone({ onDone, children }: { onDone: () => void; children: React.ReactNode }) {
  useEffect(onDone, [onDone]);
  return <>{children}</>;
}

/** Shows tasks one after another; each appears once the one before it is done. */
export function Chain({ steps, onDone }: { steps: ((done: () => void) => React.ReactNode)[]; onDone: () => void }) {
  const [n, setN] = useState(1);
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    if (n <= 1) return;
    const t = setTimeout(() => refs.current[n - 1]?.scrollIntoView({ behavior: "smooth", block: "start" }), 350);
    return () => clearTimeout(t);
  }, [n]);
  return (
    <div className="grid gap-10">
      <div className={`flex items-center gap-2 ${steps.length === 1 ? "hidden" : ""}`} aria-label={`Task ${Math.min(n, steps.length)} of ${steps.length}`}>
        {steps.map((_, k) => (
          <span key={k} className={`h-1.5 rounded-full transition-all duration-500 ${k < n - 1 ? "w-8 bg-ink/60" : k === n - 1 ? "w-12 bg-red" : "w-8 bg-line"}`} />
        ))}
        <span className="ml-1 text-[13px] text-muted">
          Task {Math.min(n, steps.length)} of {steps.length}
        </span>
      </div>
      {steps.slice(0, n).map((s, k) => (
        <motion.div key={k} ref={(el) => { refs.current[k] = el; }} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="scroll-mt-32">
          {s(() => (k === steps.length - 1 ? onDone() : setN((x) => Math.max(x, k + 2))))}
        </motion.div>
      ))}
    </div>
  );
}
