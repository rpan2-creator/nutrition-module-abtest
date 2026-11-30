"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { onCoach, TRACK_EVT, type CoachLine, type Gesture, type Mood } from "@/lib/coach";
import { track } from "@/lib/track";
import type { TrackEvent } from "@/lib/track";
import { fadeStop, hasChosen, isMuted, onMuteChange, setMuted, sfx, speak, stopSpeaking, unlock } from "@/lib/voice";
import { Bowl, type BoReact } from "./BoArt";

/*
  Bo, the course guide (v7).

  - Bo lives in the empty margin beside the lesson (a "rail") and glides
    softly up and down it. It never walks onto the content: to show you
    something it turns, points with its spoon, and the thing itself glows.
  - When there's no margin (small screens), Bo sits small in a corner and
    steps aside if that corner covers something you can tap.
  - What Bo says shows as a caption; with the voice on, a recording plays
    (the same on every device). Bo steps back while you drag or type.
  - Same words in both study versions; never gives an answer away.
*/

const SIZE = 84;
const SIZE_SM = 58;
const GLIDE = { duration: 1.1, ease: [0.45, 0, 0.2, 1] as const };

type Pos = { left: number; top: number; flip: boolean; rail: boolean; spot?: string; sw?: number; stop?: number };
type Home = { left: number; width: number; top: number; bottom: number } | null;

/** The free space in the sidebar under the course outline (large screens). */
function homeRegion(): Home {
  const nav = document.querySelector('nav[aria-label="Course outline"]') as HTMLElement | null;
  const aside = nav?.parentElement?.getBoundingClientRect();
  if (!nav || !aside || aside.width === 0 || window.innerWidth < 1024) return null;
  const n = nav.getBoundingClientRect();
  const top = Math.max(n.bottom + 10, 96);
  const bottom = window.innerHeight - 14;
  if (bottom - top < 90) return null;
  return { left: aside.left, width: aside.width, top, bottom };
}

/** A place reserved for Bo inside the lesson layout (slide or task header), if one is in view. */
function findSpot(size: number, prefer?: string): Pos | null {
  if (window.innerWidth < 1280) return null;
  const vh = window.innerHeight;
  const ok = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.top >= 70 && r.bottom <= vh - 8 ? r : null;
  };
  let best: { el: Element; r: DOMRect } | null = null;
  for (const el of Array.from(document.querySelectorAll("[data-bo-spot]"))) {
    const r = ok(el);
    if (!r) continue;
    if (prefer && el.getAttribute("data-bo-spot") === prefer) return toPos(el, r, size);
    if (!best || r.top < best.r.top) best = { el, r };
  }
  return best ? toPos(best.el, best.r, size) : null;
}
function toPos(el: Element, r: DOMRect, size: number): Pos {
  return { left: r.left, top: r.top + (r.height - size) / 2, flip: false, rail: false, spot: el.getAttribute("data-bo-spot") ?? "", sw: r.width, stop: r.top };
}

/** Bo's resting spot: the sidebar if there's room, else a free corner. */
function restPos(size: number, avoid = false): Pos {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const home = homeRegion();
  if (home) return { left: home.left + 2, top: home.bottom - size, flip: false, rail: true };
  const right = { left: w - size - 12, top: h - size - 14, flip: false, rail: false };
  const left = { left: 12, top: h - size - 14, flip: false, rail: false };
  return avoid ? left : right;
}

/** Is there something you can tap or read under this box? */
function covers(p: Pos, size: number) {
  const pts = [
    [p.left + size * 0.2, p.top + size * 0.3],
    [p.left + size * 0.8, p.top + size * 0.3],
    [p.left + size * 0.5, p.top + size * 0.6],
    [p.left + size * 0.2, p.top + size * 0.9],
    [p.left + size * 0.8, p.top + size * 0.9],
  ];
  for (const [x, y] of pts) {
    for (const el of document.elementsFromPoint(x, y)) {
      if ((el as HTMLElement).closest("[data-bo]")) continue;
      if ((el as HTMLElement).closest("button, a, input, textarea, select, label, [data-zone], [role=switch], h1, h2, h3, p")) return true;
      break;
    }
  }
  return false;
}

export function Coach() {
  const reduce = useReducedMotion();
  const [line, setLine] = useState<CoachLine | null>(null);
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [size, setSize] = useState(SIZE);
  const [pos, setPos] = useState<Pos | null>(null);
  const [aim, setAim] = useState(0);
  const [pointing, setPointing] = useState(false);
  const [react, setReact] = useState<BoReact>(null);
  const [mood, setMood] = useState<Mood>("neutral");
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMutedState] = useState(true);
  const [ask, setAskState] = useState(false);
  const setAsk = (v: boolean) => {
    askRef.current = v;
    setAskState(v);
  };
  const [burst, setBurst] = useState(0);
  const [busy, setBusy] = useState(false);
  const [guide, setGuide] = useState<{ x1: number; y1: number; x2: number; y2: number; k: number } | null>(null);
  const [dim, setDim] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const pointingRef = useRef(false);
  pointingRef.current = pointing;
  const hiddenRef = useRef(hidden);
  hiddenRef.current = hidden;
  const sideRef = useRef(false);
  const askRef = useRef(false);
  const away = useRef<Pos | null>(null); // the spot Bo walked out of, while it's away pointing

  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  useEffect(() => {
    setMutedState(isMuted());
    if (!hasChosen()) setTimeout(() => setAsk(true), 1400);
    return onMuteChange(setMutedState);
  }, []);

  /* where Bo stands: a reserved spot in the layout if one is in view, else the sidebar, else a corner */
  const posRef = useRef<Pos | null>(null);
  const [walking, setWalking] = useState(false);
  const [instant, setInstant] = useState(false);
  const walkT = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const settle = useCallback(() => {
    if (away.current) return;
    if (pointingRef.current && !posRef.current?.spot) return;
    const s = window.innerWidth >= 640 ? SIZE : SIZE_SM;
    setSize(s);
    let p: Pos | null = findSpot(s, posRef.current?.spot);
    if (!p) {
      p = restPos(s, sideRef.current);
      if (!p.rail && covers(p, s)) {
        sideRef.current = !sideRef.current;
        const q = restPos(s, sideRef.current);
        if (!covers(q, s)) p = q;
        else {
          sideRef.current = !sideRef.current;
          setDim(true);
        }
      } else setDim(false);
    } else setDim(false);
    const prev = posRef.current;
    const same = !!prev && ((prev.spot && prev.spot === p.spot) || (!prev.spot && !p.spot && Math.abs(prev.left - p.left) < 2));
    const far = !prev || Math.hypot(prev.left - p.left, prev.top - p.top) > 60;
    setInstant(!!same);
    if (!same && far && prev) {
      setWalking(true);
      clearTimeout(walkT.current);
      walkT.current = setTimeout(() => setWalking(false), 1150);
    }
    if (!prev || Math.abs(prev.left - p.left) > 0.5 || Math.abs(prev.top - p.top) > 0.5 || prev.spot !== p.spot) {
      if (pointingRef.current && prev?.spot) p = { ...p, flip: prev.flip };
      posRef.current = p;
      setPos(p);
    }
  }, []);
  useEffect(() => {
    settle();
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        settle();
      });
    };
    const iv = setInterval(settle, 600); // slides and tasks appear without scrolling
    window.addEventListener("resize", settle);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearInterval(iv);
      window.removeEventListener("resize", settle);
      window.removeEventListener("scroll", onScroll);
    };
  }, [settle]);

  const goHome = useCallback(() => {
    away.current = null;
    setPointing(false);
    pointingRef.current = false;
    setAim(0);
    if (posRef.current?.spot) {
      const p = { ...posRef.current, flip: false };
      posRef.current = p;
      setPos(p);
    }
    settle();
  }, [settle]);

  /* step back while the learner drags or types */
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const down = (e: Event) => {
      const el = e.target as HTMLElement;
      if (el.closest?.("[data-bo]")) return;
      if (el.closest?.("main")) {
        if (el.closest?.('[style*="touch-action"]') || el.closest?.("textarea, input")) fadeStop();
        setBusy(true);
        clearTimeout(t);
        t = setTimeout(() => setBusy(false), 2600);
      }
    };
    // small screens: when the learner scrolls by hand, the floating caption steps aside too
    const swipe = () => {
      if (window.innerWidth >= 1024) return;
      setBusy(true);
      clearTimeout(t);
      t = setTimeout(() => setBusy(false), 2600);
    };
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("keydown", down);
    window.addEventListener("touchmove", swipe, { passive: true });
    window.addEventListener("wheel", swipe, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("keydown", down);
      window.removeEventListener("touchmove", swipe);
      window.removeEventListener("wheel", swipe);
    };
  }, []);

  const gesture = (g: Gesture | undefined, l: CoachLine) => {
    if (l.wave || g === "wave") {
      setReact("wave");
      later(() => setReact(null), 1400);
    } else if (g === "cheer" || g === "nod") {
      setReact("hop");
      if (g === "cheer") setBurst((b) => b + 1);
      later(() => setReact(null), 950);
    } else if (g === "shrug") {
      setReact("tilt");
      later(() => setReact(null), 950);
    }
  };

  const say = useCallback(
    (l: CoachLine) => {
      clearTimers();
      if (away.current) {
        posRef.current = away.current;
        away.current = null;
      }
      setGuide(null);
      setLine(l);
      setMood(l.gesture === "think" || l.gesture === "write" ? "think" : l.mood ?? "neutral");
      if (hiddenRef.current) return;
      setOpen(true);
      const voiced = speak(l.text, { id: l.id, onStart: () => setSpeaking(true), onEnd: () => setSpeaking(false) });
      if (!voiced) {
        setSpeaking(false);
        sfx("pop");
      }
      gesture(l.gesture, l);

      const el = l.target ? (document.querySelector(l.target) as HTMLElement | null) : null;
      if (el) {
        el.classList.remove("coach-target");
        void el.offsetWidth;
        el.classList.add("coach-target");
        later(() => el.classList.remove("coach-target"), 2800);
      }
      const r = el?.getBoundingClientRect();
      const visible = !!r && r.bottom > 80 && r.top < window.innerHeight - 40 && r.width > 0;
      const s = sizeRef.current;
      const rest = restPos(s, sideRef.current);
      const home = homeRegion();
      const cur = posRef.current;
      if (r && visible && !reduce && cur?.spot) {
        // In its spot. If there's free margin beside the target, Bo walks out to stand next to it
        // (never on it), points, then walks back. Otherwise it turns and points from the spot.
        const mr = document.querySelector("main")?.getBoundingClientRect();
        const margin = mr ? window.innerWidth - mr.right : 0;
        let p2: Pos = { ...cur };
        if (margin >= s + 10 && r.right > (mr?.right ?? 0) - 260) {
          const top = Math.min(Math.max(80, r.top + Math.min(r.height, 220) / 2 - s / 2), window.innerHeight - s - 16);
          const cand: Pos = { left: (mr?.right ?? 0) + (margin - s) / 2, top, flip: true, rail: false, spot: cur.spot, sw: cur.sw, stop: cur.stop };
          if (!covers(cand, s)) p2 = cand;
        }
        const cx = p2.left + s / 2;
        const cy = p2.top + s * 0.58;
        const tx = Math.min(Math.max(r.left + 24, cx - 400), r.right - 24);
        const ty = Math.min(Math.max(r.top + 24, cy + 40), r.bottom - 24);
        const flip = tx < cx;
        const ang = (Math.atan2(ty - cy, Math.abs(tx - cx)) * 180) / Math.PI;
        p2 = { ...p2, flip };
        const moved = p2.left !== cur.left || p2.top !== cur.top;
        away.current = moved ? cur : null;
        if (moved) {
          setWalking(true);
          clearTimeout(walkT.current);
          walkT.current = setTimeout(() => setWalking(false), 1150);
        }
        setInstant(false);
        posRef.current = p2;
        setPos(p2);
        setAim(Math.max(-60, Math.min(70, ang)));
        setPointing(true);
        pointingRef.current = true;
        // a dotted guide line from the spoon to the thing, drawn once Bo has arrived
        const sx = flip ? p2.left + s * 0.12 : p2.left + s * 0.88;
        const sy = p2.top + s * 0.45;
        const gx = Math.min(Math.max(r.left + 30, Math.min(r.right - 30, sx)), r.right - 30);
        const gy = Math.min(Math.max(r.top + 20, sy), r.bottom - 20);
        later(() => setGuide({ x1: sx, y1: sy, x2: gx === sx ? Math.max(r.left + 30, sx - 120) : gx, y2: gy, k: Date.now() }), moved ? 1150 : 350);
        later(() => setGuide(null), moved ? 4000 : 3200);
        later(() => {
          away.current = null;
          posRef.current = cur;
          setWalking(moved);
          if (moved) walkT.current = setTimeout(() => setWalking(false), 1150);
          goHome();
        }, 5600);
      } else if (r && visible && !reduce && rest.rail && home && !askRef.current) {
        // stay at the bottom of the sidebar (so the speech bubble has room above) and point across at it
        const top = rest.top;
        setPos({ ...rest, top });
        const cx = rest.left + s * 0.83;
        const cy = top + s * 0.58;
        const tx = Math.max(r.left + 12, cx + 40);
        const ty = Math.min(Math.max(r.top + 16, cy - 60), r.bottom - 16);
        setAim(Math.max(-60, Math.min(60, (Math.atan2(ty - cy, tx - cx) * 180) / Math.PI)));
        setPointing(true);
        pointingRef.current = true;
        later(goHome, 5600);
      } else if (pointingRef.current) goHome();
      const readMs = (window.innerWidth < 1024 ? 2600 : 4200) + l.text.length * (window.innerWidth < 1024 ? 30 : 45);
      later(() => setOpen(false), voiced ? Math.max(readMs, 2400 + l.text.length * 70) : readMs);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reduce, goHome],
  );

  // lines that arrive in a burst (fast clicking): only the last one is said
  const pend = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(
    () =>
      onCoach((l) => {
        clearTimeout(pend.current);
        pend.current = setTimeout(() => say(l), 220);
      }),
    [say],
  );

  /* small reactions to answers inside teaching activities (no words) */
  useEffect(() => {
    const h = (e: Event) => {
      const t = (e as CustomEvent<TrackEvent>).detail;
      if (!t || t.phase !== "learn" || t.event_type !== "answer" || typeof t.correct !== "boolean") return;
      if ((t.meta as { final?: boolean } | undefined)?.final) return; // scored items speak for themselves
      setReact(t.correct ? "hop" : "tilt");
      sfx(t.correct ? "happy" : "miss");
      setTimeout(() => setReact(null), 950);
    };
    window.addEventListener(TRACK_EVT, h);
    return () => window.removeEventListener(TRACK_EVT, h);
  }, []);

  useEffect(
    () => () => {
      clearTimers();
      stopSpeaking();
    },
    [],
  );

  function voiceOn() {
    unlock();
    setMuted(false);
    setAsk(false);
    track({ phase: "learn", screen: "coach", event_type: "click", meta: { action: "voice_on_prompt" } });
    if (line) setTimeout(() => say({ ...line, target: undefined }), 250);
  }
  function textOnly() {
    setMuted(true);
    setAsk(false);
    track({ phase: "learn", screen: "coach", event_type: "click", meta: { action: "voice_text_only" } });
  }

  if (!pos) return null;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const talking = speaking || (open && !!line && muted);
  const quiet = busy && !open;
  // caption: a speech bubble beside / above Bo, inside Bo's own space
  const home = typeof document !== "undefined" ? homeRegion() : null;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  let bub: React.CSSProperties;
  let tail: "left" | "bottom";
  const anchor = away.current ?? pos;
  if (anchor.spot && anchor.sw) {
    bub = away.current ? { left: anchor.left, top: (anchor.stop ?? anchor.top) + 2, width: anchor.sw } : { left: anchor.left + size + 6, top: (anchor.stop ?? anchor.top) + 2, width: anchor.sw - size - 6 };
    tail = "left";
  } else if (home && pos.rail) {
    const roomAbove = pos.top - home.top;
    if (roomAbove >= 96) {
      bub = { left: home.left, width: home.width, bottom: vh - pos.top + 8 };
      tail = "bottom";
    } else {
      bub = { left: pos.left + size + 6, width: Math.max(150, home.width - size - 8), bottom: vh - pos.top - size };
      tail = "left";
    }
  } else {
    const w = Math.min(280, vw - 24);
    bub = pos.left > vw / 2 ? { right: 12, width: w, bottom: vh - pos.top + 8 } : { left: 12, width: w, bottom: vh - pos.top + 8 };
    tail = "bottom";
  }

  return (
    <>
      <AnimatePresence>
        {guide && !hidden && (
          <motion.svg key={guide.k} className="pointer-events-none fixed inset-0 z-40 h-full w-full" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.4 } }} aria-hidden>
            <motion.path
              d={`M${guide.x1},${guide.y1} Q${(guide.x1 + guide.x2) / 2},${Math.min(guide.y1, guide.y2) - 50} ${guide.x2},${guide.y2}`}
              fill="none"
              stroke="#e0a43c"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="2 7"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.7, ease: [0.3, 0.7, 0.2, 1] }}
            />
            <motion.circle cx={guide.x2} cy={guide.y2} r="7" fill="none" stroke="#e0a43c" strokeWidth="2.5" initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.4, 1], opacity: 1 }} transition={{ delay: 0.6, duration: 0.5 }} style={{ transformOrigin: `${guide.x2}px ${guide.y2}px` }} />
          </motion.svg>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {open && line && !hidden && !ask && !(busy && !pos.spot && !pos.rail) && (
          <motion.div
            key={line.text}
            role="status"
            aria-live="polite"
            data-bo
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: busy ? 0.55 : 1, y: 0 }}
            exit={{ opacity: 0, y: 6, transition: { duration: 0.25 } }}
            transition={{ duration: 0.45, ease: [0.3, 0.7, 0.2, 1] }}
            style={bub}
            className={`pointer-events-none fixed z-50 flex items-start gap-2 rounded-[18px] border border-line bg-tray px-3.5 py-2.5 shadow-[0_14px_32px_-18px_rgba(42,6,6,0.5)] ${tail === "left" ? "rounded-bl-[6px]" : "rounded-bl-[6px]"}`}
          >
            <p className="flex-1 text-[14.5px] leading-snug">
              <span className="mr-1.5 text-[12px] font-semibold text-red-2">Bo</span>
              {line.text}
            </p>
            <button
              onClick={() => {
                setOpen(false);
                stopSpeaking();
                goHome();
                track({ phase: "learn", screen: "coach", event_type: "click", meta: { action: "coach_close_bubble" } });
              }}
              aria-label="Close Bo's message"
              className="pointer-events-auto -mr-1 grid h-6 w-6 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-cream-2 hover:text-ink"
            >
              <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" aria-hidden>
                <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* first visit: ask about the voice */}
      <AnimatePresence>
        {ask && !hidden && home && (
          <motion.div
            data-bo
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.45, ease: [0.3, 0.7, 0.2, 1] }}
            style={{ left: home.left, bottom: vh - (home.bottom - size) + 10, width: home.width }}
            className="fixed z-50 rounded-[20px] border border-line bg-tray p-4 shadow-[0_18px_40px_-20px_rgba(42,6,6,0.55)]"
          >
            <p className="text-[15px] font-semibold leading-snug">Want to hear me?</p>
            <p className="mt-1 text-[13.5px] leading-snug text-muted">I&rsquo;ll read my tips aloud. Captions stay on either way.</p>
            <div className="mt-3 flex gap-2">
              <button onClick={() => voiceOn()} className="btn-primary !px-4 !py-2 !text-[14px]">
                Turn on voice
              </button>
              <button onClick={() => textOnly()} className="rounded-full border border-line px-3.5 py-2 text-[14px] font-semibold text-muted hover:border-ink hover:text-ink">
                Text only
              </button>
            </div>
          </motion.div>
        )}
        {ask && !hidden && !home && (
          <motion.div
            data-bo
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.4, ease: [0.3, 0.7, 0.2, 1] }}
            style={pos.left > vw / 2 ? { right: 12, bottom: vh - restPos(size).top + 8 } : { left: 12, bottom: vh - restPos(size).top + 8 }}
            className="fixed z-50 flex items-center gap-1 rounded-full border border-line bg-tray py-1 pl-1 pr-1 shadow-[0_12px_28px_-16px_rgba(42,6,6,0.55)]"
          >
            <button onClick={() => voiceOn()} className="rounded-full bg-ink px-3.5 py-1.5 text-[13px] font-semibold text-white">
              🔊 Hear Bo
            </button>
            <button onClick={() => textOnly()} aria-label="Text only" className="grid h-7 w-7 place-items-center rounded-full text-muted hover:text-ink">
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        data-bo
        className="group pointer-events-none fixed z-50"
        initial={false}
        animate={{ left: pos.left, top: hidden ? (typeof window !== "undefined" ? window.innerHeight : 800) - size * 0.42 : pos.top, opacity: quiet || dim ? 0.45 : 1, scale: quiet ? 0.88 : 1 }}
        transition={reduce || instant ? { duration: 0, opacity: { duration: 0.4 }, scale: { duration: 0.4 } } : GLIDE}
        style={{ width: size, height: size }}
      >
        <motion.div
          className="h-full w-full"
          style={{ transformOrigin: "50% 95%" }}
          animate={reduce ? { y: 0 } : walking ? { y: [0, -4, 0, -4, 0, -4, 0], rotate: [0, -5, 0, 5, 0, -4, 0] } : pointing ? { y: 0, rotate: 0 } : { y: [0, -3, 0], rotate: 0 }}
          transition={walking ? { duration: 1.1, ease: "easeInOut" } : { duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
        >
          <motion.button
            type="button"
            className="pointer-events-auto relative block h-full w-full rounded-full"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.3, 0.7, 0.2, 1], delay: 0.3 }}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            style={{ scaleX: pos.flip ? -1 : 1 }}
            onClick={() => {
              unlock();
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
        </motion.div>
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
            className="pointer-events-auto absolute -left-1 -top-1 grid h-6 w-6 place-items-center rounded-full border border-line bg-tray text-muted opacity-0 shadow-sm transition-opacity hover:text-ink focus-visible:opacity-100 group-hover:opacity-100"
            aria-label="Tuck Bo away"
            title="Tuck Bo away"
          >
            <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" aria-hidden>
              <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            </svg>
          </button>
        )}
        {!hidden && (
          <button
            type="button"
            onClick={() => {
              const m = !muted;
              setMuted(m);
              setAsk(false);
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

export { Bowl };
