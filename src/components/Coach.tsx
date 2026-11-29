"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { onCoach, TRACK_EVT, type CoachLine, type Mood } from "@/lib/coach";
import { track } from "@/lib/track";
import type { TrackEvent } from "@/lib/track";
import { isMuted, onMuteChange, setMuted, speak, stopSpeaking, voiceSupported } from "@/lib/voice";

/*
  Bo, the course guide: a personified bowl.

  Embodiment (Clark & Mayer; course module M17.2b): an agent need not look
  realistic but should behave like a person. So Bo goes to the thing it is
  talking about and points at it with its spoon (pointing doubles as
  signalling / contiguity), its eyes follow what the learner does, and it
  reacts to answers. Coherence: no idle chatter, only a blink and a slow
  breath; the learner can tuck Bo away. Personalization: short first-person
  lines. Bo says exactly the same things in both study versions, never gives
  an answer away, and is not shown on the pre-check or post-check.
*/

const SIZE = 78;
const SIZE_SM = 52;
const RIGHT = ["That's it.", "Yes — nicely done.", "Spot on.", "Exactly."];
const WRONG_FIRST = "Not quite. Read the hint and try once more.";
const WRONG_FINAL = "Tricky one. Read why, then keep going.";
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

type Pos = { left: number; top: number };

function dockPos(size: number): Pos {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (w >= 1024) return { left: Math.max(22, (w - 1280) / 2 + 26), top: h - size - 26 };
  return { left: w - size - 14, top: h - size - 16 };
}

export function Coach() {
  const reduce = useReducedMotion();
  const [line, setLine] = useState<CoachLine | null>(null);
  const [shown, setShown] = useState("");
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [size, setSize] = useState(SIZE);
  const [pos, setPos] = useState<Pos | null>(null);
  const [aim, setAim] = useState(0);
  const [pointing, setPointing] = useState(false);
  const [react, setReact] = useState<"hop" | "tilt" | null>(null);
  const [mood, setMood] = useState<Mood>("neutral");
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMutedState] = useState(true);
  const [canSpeak, setCanSpeak] = useState(false);
  const [burst, setBurst] = useState(0);
  useEffect(() => {
    setCanSpeak(voiceSupported());
    setMutedState(isMuted());
    return onMuteChange(setMutedState);
  }, []);
  const misses = useRef<Record<string, number>>({});
  const lastAnswerAt = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const home = useRef<Pos>({ left: 0, top: 0 });
  const pointingRef = useRef(false);
  pointingRef.current = pointing;

  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  useEffect(() => {
    const place = () => {
      const s = window.innerWidth >= 640 ? SIZE : SIZE_SM;
      setSize(s);
      home.current = dockPos(s);
      if (!pointingRef.current) setPos(home.current);
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, []);

  const goHome = useCallback(() => {
    setPointing(false);
    setAim(0);
    setPos(home.current);
  }, []);

  useEffect(() => {
    if (!pointing) return;
    const h = () => goHome();
    window.addEventListener("scroll", h, { passive: true, once: true });
    return () => window.removeEventListener("scroll", h);
  }, [pointing, goHome]);

  const hiddenRef = useRef(hidden);
  hiddenRef.current = hidden;

  const say = useCallback(
    (l: CoachLine) => {
      clearTimers();
      setLine(l);
      setMood(l.mood ?? "neutral");
      if (hiddenRef.current) return;
      setOpen(true);
      const voiced = speak(l.text, { onStart: () => setSpeaking(true), onEnd: () => setSpeaking(false) });
      if (!voiced) setSpeaking(false);
      if (l.mood === "happy" || l.mood === "wow") setBurst((b) => b + 1);

      const el = l.target ? (document.querySelector(l.target) as HTMLElement | null) : null;
      if (el) {
        el.classList.remove("coach-target");
        void el.offsetWidth;
        el.classList.add("coach-target");
        later(() => el.classList.remove("coach-target"), 2600);
      }
      const r = el?.getBoundingClientRect();
      const visible = !!r && r.bottom > 90 && r.top < window.innerHeight - 60 && r.width > 0;
      const s = window.innerWidth >= 640 ? SIZE : SIZE_SM;
      if (r && visible && !reduce && window.innerWidth >= 640) {
        // stand just above the element's top-left corner and point down at it;
        // if there's no room above, stand to its left and point across
        let left: number, top: number;
        if (r.top - s - 6 > 96) {
          left = Math.min(Math.max(8, r.left - s * 0.35), window.innerWidth - s - 8);
          top = r.top - s - 4;
        } else {
          left = Math.max(8, r.left - s * 1.28);
          top = Math.min(Math.max(96, r.top - s * 0.15), window.innerHeight - s - 8);
        }
        setPos({ left, top });
        const cx = left + s * 0.86;
        const cy = top + s * 0.58;
        const tx = Math.max(r.left + 14, cx + 18);
        const ty = Math.max(r.top + 10, cy + 6);
        setAim((Math.atan2(ty - cy, tx - cx) * 180) / Math.PI);
        setPointing(true);
        later(goHome, 5200);
      } else if (pointingRef.current) goHome();
      const small = window.innerWidth < 640; // on phones the bubble sits over content, so it folds sooner
      const readMs = small ? 3800 + l.text.length * 25 : 7000 + l.text.length * 35;
      later(() => setOpen(false), voiced ? Math.max(readMs, 2600 + l.text.length * 75) : readMs);
    },
    [reduce, goHome],
  );

  useEffect(() => onCoach(say), [say]);

  useEffect(() => {
    const h = (e: Event) => {
      const t = (e as CustomEvent<TrackEvent>).detail;
      if (!t || t.phase !== "learn" || t.event_type !== "answer" || typeof t.correct !== "boolean") return;
      const now = Date.now();
      const key = t.item_id ?? t.screen;
      // sorting tasks log many answers at once; main tasks say their own line right after
      const quiet = now - lastAnswerAt.current < 1500 || !!(t.meta as { final?: boolean } | undefined)?.final;
      lastAnswerAt.current = now;
      if (t.correct) {
        misses.current[key] = 0;
        setReact("hop");
        if (!quiet) say({ text: pick(RIGHT), mood: "happy" });
      } else {
        const n = (misses.current[key] = (misses.current[key] ?? 0) + 1);
        setReact("tilt");
        if (!quiet) say({ text: n >= 2 ? WRONG_FINAL : WRONG_FIRST, mood: "encourage" });
      }
      setTimeout(() => setReact(null), 900);
    };
    window.addEventListener(TRACK_EVT, h);
    return () => window.removeEventListener(TRACK_EVT, h);
  }, [say]);

  useEffect(() => {
    if (!line) return;
    if (reduce) {
      setShown(line.text);
      return;
    }
    setShown("");
    let i = 0;
    const slow = !isMuted() && voiceSupported();
    const id = setInterval(() => {
      i += 2;
      setShown(line.text.slice(0, i));
      if (i >= line.text.length) clearInterval(id);
    }, slow ? 62 : 20);
    return () => clearInterval(id);
  }, [line, reduce]);

  useEffect(
    () => () => {
      clearTimers();
      stopSpeaking();
    },
    [],
  );

  if (!pos) return null;
  const talking = (!!line && open && shown.length < line.text.length) || speaking;
  const bubbleAbove = typeof window !== "undefined" && window.innerWidth < 640 ? true : pos.top > 170;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const bubbleW = Math.min(290, vw - 80);
  const bubbleLeft = vw < 640 ? Math.max(8, pos.left - bubbleW - 6) : Math.min(Math.max(8, pos.left - 12), vw - bubbleW - 8);
  // phones: beside Bo, bottom-aligned; larger screens: above (or below) Bo
  const bubbleTop = vw < 640 ? pos.top + size : bubbleAbove ? pos.top - 10 : pos.top + size + 10;

  return (
    <>
      <AnimatePresence>
        {open && line && !hidden && (
          <motion.div
            key="bubble"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, scale: 0.94, left: bubbleLeft, top: bubbleTop }}
            animate={{ opacity: 1, scale: 1, left: bubbleLeft, top: bubbleTop }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 150, damping: 20 }}
            style={{ translateY: bubbleAbove ? "-100%" : "0%", transformOrigin: bubbleAbove ? "20% 100%" : "20% 0%" }}
            className="pointer-events-auto fixed z-50 w-[min(290px,calc(100vw-80px))] rounded-[18px] border border-line bg-tray px-4 pb-3 pt-2.5 shadow-[0_14px_36px_-16px_rgba(42,6,6,0.45)]"
          >
            <div className="flex items-center justify-between">
              <p className="text-[12.5px] font-semibold text-red-2">Bo</p>
              <button
                onClick={() => {
                  setOpen(false);
                  stopSpeaking();
                  goHome();
                  track({ phase: "learn", screen: "coach", event_type: "click", meta: { action: "coach_close_bubble" } });
                }}
                aria-label="Close Bo's message"
                className="-mr-1.5 grid h-6 w-6 place-items-center rounded-full text-muted transition-colors hover:bg-cream-2 hover:text-ink"
              >
                <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" aria-hidden>
                  <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <p className="relative mt-0.5 text-[15px] leading-snug">
              <span className="invisible">{line.text}</span>
              <span className="absolute inset-0">{shown}</span>
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        className="group pointer-events-none fixed z-50"
        initial={false}
        animate={{ left: pos.left, top: hidden ? window.innerHeight - size * 0.45 : pos.top }}
        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 130, damping: 17, mass: 0.9 }}
        style={{ width: size, height: size }}
      >
        <motion.button
          type="button"
          className="pointer-events-auto relative block h-full w-full rounded-full"
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.4 }}
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            if (hidden) {
              setHidden(false);
              hiddenRef.current = false;
              track({ phase: "learn", screen: "coach", event_type: "click", meta: { action: "coach_show" } });
              if (line) setTimeout(() => say({ ...line, target: undefined }), 350);
              return;
            }
            if (line) say({ ...line, target: undefined });
            track({ phase: "learn", screen: "coach", event_type: "click", meta: { action: "coach_repeat" } });
          }}
          aria-label={hidden ? "Bring Bo back" : "Hear Bo's last tip again"}
        >
          <Bowl mood={mood} talking={talking} aim={aim} react={react} pointing={pointing} speaking={speaking} burst={burst} />
        </motion.button>
        {!hidden && (
          <button
            type="button"
            onClick={() => {
              setHidden(true);
              setOpen(false);
              stopSpeaking();
              goHome();
              track({ phase: "learn", screen: "coach", event_type: "click", meta: { action: "coach_hide" } });
            }}
            className="pointer-events-auto absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full border border-line bg-tray text-muted opacity-0 shadow-sm transition-opacity hover:text-ink focus-visible:opacity-100 group-hover:opacity-100"
            aria-label="Tuck Bo away"
            title="Tuck Bo away"
          >
            <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" aria-hidden>
              <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            </svg>
          </button>
        )}
        {canSpeak && !hidden && (
          <button
            type="button"
            onClick={() => {
              const m = !muted;
              setMuted(m);
              track({ phase: "learn", screen: "coach", event_type: "click", meta: { action: m ? "voice_mute" : "voice_unmute" } });
              if (!m && line) setTimeout(() => say({ ...line, target: undefined }), 150);
            }}
            className={`pointer-events-auto absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full border shadow-sm transition-[background-color,transform] active:scale-90 ${muted ? "border-line bg-tray text-muted hover:text-ink" : "border-ink bg-ink text-white"}`}
            aria-label={muted ? "Turn Bo's voice on" : "Mute Bo"}
            aria-pressed={!muted}
            title={muted ? "Turn Bo's voice on" : "Mute Bo"}
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
              <path d="M2 6h2.5L8 3v10L4.5 10H2z" fill="currentColor" />
              {muted ? (
                <path d="M10.5 6l4 4M14.5 6l-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              ) : (
                <path d="M10.5 5.5a3.5 3.5 0 010 5M12.5 3.5a6.3 6.3 0 010 9" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
              )}
            </svg>
          </button>
        )}
      </motion.div>
    </>
  );
}

/* ───────────────────────── the bowl ───────────────────────── */

const INK = "#2a0606";

export function Bowl({
  mood = "neutral",
  talking = false,
  aim = 0,
  react = null,
  pointing = false,
  speaking = false,
  burst = 0,
}: {
  mood?: Mood;
  talking?: boolean;
  aim?: number;
  react?: "hop" | "tilt" | null;
  pointing?: boolean;
  speaking?: boolean;
  burst?: number;
}) {
  const reduce = useReducedMotion();
  const [blink, setBlink] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(false);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (reduce) return;
    let t: ReturnType<typeof setTimeout>;
    const loop = () => {
      t = setTimeout(() => {
        setBlink(true);
        setTimeout(() => setBlink(false), 120);
        loop();
      }, 2400 + Math.random() * 3000);
    };
    loop();
    return () => clearTimeout(t);
  }, [reduce]);

  useEffect(() => {
    if (!talking || reduce) {
      setMouthOpen(false);
      return;
    }
    const id = setInterval(() => setMouthOpen((m) => !m), 110);
    return () => clearInterval(id);
  }, [talking, reduce]);

  useEffect(() => {
    if (reduce) return;
    const h = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height * 0.7);
      const d = Math.max(1, Math.hypot(dx, dy));
      const k = Math.min(1, d / 120);
      setLook({ x: (dx / d) * 2.2 * k, y: (dy / d) * 1.7 * k });
    };
    window.addEventListener("pointermove", h, { passive: true });
    return () => window.removeEventListener("pointermove", h);
  }, [reduce]);

  const rad = (aim * Math.PI) / 180;
  const eyes = pointing ? { x: Math.cos(rad) * 2.2, y: Math.sin(rad) * 1.7 } : mood === "think" ? { x: 1.4, y: -1.7 } : look;
  const happy = mood === "happy";
  const spoonAngle = pointing ? aim : mood === "think" ? -62 : 58;

  return (
    <motion.svg
      ref={ref}
      viewBox="0 0 100 100"
      className="h-full w-full overflow-visible"
      aria-hidden
      animate={react === "hop" && !reduce ? { y: [0, -14, 0, -5, 0] } : react === "tilt" && !reduce ? { rotate: [0, -9, 6, -3, 0] } : { y: 0, rotate: 0 }}
      transition={{ duration: 0.7, ease: "easeOut" }}
      style={{ transformOrigin: "50% 90%" }}
    >
      <ellipse cx="50" cy="94" rx="28" ry="3.6" fill="rgba(42,6,6,.15)" />

      {/* voice waves, on the side away from the spoon */}
      <AnimatePresence>
        {speaking && !reduce && (
          <motion.g key="waves" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {[0, 1, 2].map((k) => (
              <motion.path
                key={k}
                d={`M${2 - k * 6} ${62 - k * 4}q-${5 + k * 2} ${10 + k * 4} 0 ${20 + k * 8}`}
                fill="none"
                stroke="var(--red)"
                strokeWidth="2.2"
                strokeLinecap="round"
                animate={{ opacity: [0, 0.9, 0] }}
                transition={{ duration: 1.1, repeat: Infinity, delay: k * 0.18 }}
              />
            ))}
          </motion.g>
        )}
      </AnimatePresence>

      {/* a little burst of sparkles when Bo is pleased */}
      <AnimatePresence>
        {burst > 0 && !reduce && (
          <motion.g key={`burst-${burst}`} initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 1.1, delay: 0.5 }}>
            {[
              [-6, 14, "var(--carb)"],
              [50, -12, "var(--red)"],
              [104, 16, "var(--fiber)"],
              [22, -2, "var(--protein)"],
              [80, -4, "var(--fat)"],
            ].map(([x, y, c], k) => (
              <motion.path
                key={k}
                d="M0-5L1.4-1.4 5 0 1.4 1.4 0 5-1.4 1.4-5 0-1.4-1.4z"
                fill={c as string}
                initial={{ x: 50, y: 45, scale: 0, rotate: 0 }}
                animate={{ x: x as number, y: y as number, scale: [0, 1.4, 1], rotate: 90 }}
                transition={{ duration: 0.6, ease: "easeOut", delay: k * 0.04 }}
              />
            ))}
          </motion.g>
        )}
      </AnimatePresence>

      <motion.g
        animate={reduce ? undefined : { scaleY: [1, 1.02, 1], scaleX: [1, 0.99, 1] }}
        transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
        style={{ transformOrigin: "50px 88px", transformBox: "view-box" }}
      >
        {/* what's in the bowl: the four role colours */}
        <circle cx="33" cy="41" r="8" fill="var(--carb)" />
        <circle cx="46" cy="37.5" r="9" fill="var(--protein)" />
        <path d="M56 43c2-10 11-14 18-11-1 8-8 12-18 11z" fill="var(--fiber)" />
        <circle cx="66" cy="44" r="5" fill="var(--fat)" />
        <ellipse cx="50" cy="46" rx="41" ry="7.5" fill="#efe6cc" stroke={INK} strokeWidth="2.2" />
        <path d="M9 46c0 25 18 42 41 42s41-17 41-42c-6 5-22 7.5-41 7.5S15 51 9 46z" fill="#fffdf4" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M13.5 57c9 5.5 21.5 8.5 36.5 8.5s27.5-3 36.5-8.5" fill="none" stroke="var(--red)" strokeWidth="3" strokeLinecap="round" />
        <path d="M38 87.6h24" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M18 62c1.5 6 4.5 11 9 15" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />

        {/* face */}
        <g>
          {happy ? (
            <g stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round">
              <path d="M34.5 73q4.5-5 9 0" />
              <path d="M56.5 73q4.5-5 9 0" />
            </g>
          ) : (
            <g>
              <ellipse cx="39" cy="72" rx="4.4" ry={blink ? 0.5 : mood === "wow" ? 5.4 : 4.8} fill="#fff" stroke={INK} strokeWidth="1.6" />
              <ellipse cx="61" cy="72" rx="4.4" ry={blink ? 0.5 : mood === "wow" ? 5.4 : 4.8} fill="#fff" stroke={INK} strokeWidth="1.6" />
              {!blink && (
                <g transform={`translate(${eyes.x} ${eyes.y})`} style={{ transition: "transform .16s ease-out" }}>
                  <circle cx="39" cy="72.4" r="2.4" fill={INK} />
                  <circle cx="61" cy="72.4" r="2.4" fill={INK} />
                  <circle cx="39.9" cy="71.5" r=".8" fill="#fff" />
                  <circle cx="61.9" cy="71.5" r=".8" fill="#fff" />
                </g>
              )}
              <path
                d={mood === "encourage" ? "M34 64.5q5-2.6 9 .6M57 65q4-3.2 9-.6" : mood === "think" ? "M34.5 65q4.5-1 9 0M56.5 63q4.5-2.2 9 1" : "M34.5 64.5q4.5-2 9 0M56.5 64.5q4.5-2 9 0"}
                stroke={INK}
                strokeWidth="1.8"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          )}
          <circle cx="31" cy="79" r="3.2" fill="#e0727a" opacity={happy ? 0.55 : 0.3} />
          <circle cx="69" cy="79" r="3.2" fill="#e0727a" opacity={happy ? 0.55 : 0.3} />
          {mouthOpen ? (
            <ellipse cx="50" cy="80.5" rx="3.4" ry="2.6" fill="#5a1717" />
          ) : happy ? (
            <path d="M44.5 78.5q5.5 6 11 0z" fill="#5a1717" />
          ) : mood === "think" ? (
            <path d="M46 80.5q4-1.4 8 .6" stroke="#5a1717" strokeWidth="2" fill="none" strokeLinecap="round" />
          ) : mood === "wow" ? (
            <ellipse cx="50" cy="81" rx="2.4" ry="2.8" fill="#5a1717" />
          ) : (
            <path d="M45.5 79q4.5 4 9 0" stroke="#5a1717" strokeWidth="2" fill="none" strokeLinecap="round" />
          )}
        </g>
      </motion.g>

      {/* the spoon is Bo's hand; it pivots on the bowl's right side */}
      <motion.g
        initial={false}
        animate={{ rotate: spoonAngle }}
        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 170, damping: 12 }}
        style={{ transformOrigin: "86px 58px", transformBox: "view-box" }}
      >
        <path d="M86 58h20" stroke={INK} strokeWidth="5.6" strokeLinecap="round" />
        <path d="M86 58h20" stroke="#dccca6" strokeWidth="2.8" strokeLinecap="round" />
        <ellipse cx="112.5" cy="58" rx="7.5" ry="5" fill="#dccca6" stroke={INK} strokeWidth="2" />
      </motion.g>
    </motion.svg>
  );
}
