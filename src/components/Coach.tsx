"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { onCoach, TRACK_EVT, type CoachLine, type Mood } from "@/lib/coach";
import { track } from "@/lib/track";
import type { TrackEvent } from "@/lib/track";
import { getVoiceName, isMuted, listVoices, onMuteChange, setMuted, setVoiceName, sfx, speak, stopSpeaking, voiceSupported } from "@/lib/voice";
import { Bowl, type BoReact } from "./BoArt";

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

const SIZE = 96;
const SIZE_SM = 64;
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
  const [react, setReact] = useState<BoReact>(null);
  const [mood, setMood] = useState<Mood>("neutral");
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMutedState] = useState(true);
  const [canSpeak, setCanSpeak] = useState(false);
  const [burst, setBurst] = useState(0);
  const [voiceMenu, setVoiceMenu] = useState(false);
  const [voices, setVoices] = useState<{ name: string; lang: string }[]>([]);
  const [voiceName, setVName] = useState<string | null>(null);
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
      if (!voiced) sfx("pop");
      if (l.wave) {
        setReact("wave");
        later(() => setReact(null), 1300);
      }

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
        const cx = left + s * 0.83;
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
        sfx("happy");
        if (!quiet) say({ text: pick(RIGHT), mood: "happy" });
      } else {
        const n = (misses.current[key] = (misses.current[key] ?? 0) + 1);
        setReact("tilt");
        sfx("miss");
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
            className="pointer-events-none fixed z-50 w-[min(290px,calc(100vw-80px))] rounded-[18px] border border-line bg-tray px-4 pb-3 pt-2.5 shadow-[0_14px_36px_-16px_rgba(42,6,6,0.45)]"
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
                className="pointer-events-auto -mr-1.5 grid h-6 w-6 place-items-center rounded-full text-muted transition-colors hover:bg-cream-2 hover:text-ink"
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
        {canSpeak && !hidden && !muted && (
          <button
            type="button"
            onClick={() => {
              const list = listVoices().slice(0, 7).map((v) => ({ name: v.name, lang: v.lang }));
              setVoices(list);
              setVName(getVoiceName() ?? list[0]?.name ?? null);
              setVoiceMenu((m) => !m);
            }}
            className="pointer-events-auto absolute -bottom-1 right-6 grid h-7 w-7 place-items-center rounded-full border border-line bg-tray text-[12px] text-muted shadow-sm hover:text-ink"
            aria-label="Choose Bo's voice"
            title="Choose Bo's voice"
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
              <path d="M8 1.5a2.5 2.5 0 012.5 2.5v4a2.5 2.5 0 01-5 0V4A2.5 2.5 0 018 1.5zM3.5 8a4.5 4.5 0 009 0M8 12.5V15" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        )}
        <AnimatePresence>
          {voiceMenu && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              className="pointer-events-auto absolute bottom-[calc(100%+8px)] left-0 z-50 w-[250px] rounded-2xl border border-line bg-tray p-2 shadow-xl"
            >
              <p className="px-2 pb-1 pt-1 text-[12px] font-semibold text-muted">Bo&rsquo;s voice (on this device)</p>
              {voices.length === 0 && <p className="px-2 py-2 text-[13px] text-muted">No English voices found.</p>}
              {voices.map((v) => (
                <button
                  key={v.name}
                  onClick={() => {
                    setVoiceName(v.name);
                    setVName(v.name);
                    track({ phase: "learn", screen: "coach", event_type: "click", meta: { action: "voice_pick", voice: v.name } });
                    speak("Hi! This is how I sound.");
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-left text-[13px] ${voiceName === v.name ? "bg-cream-2 font-semibold" : "hover:bg-cream-2"}`}
                >
                  <span className="truncate">{v.name.replace(/Microsoft |Google | Online \(Natural\).*$/g, "")}</span>
                  <span className="shrink-0 text-[11px] text-muted">{v.lang}</span>
                </button>
              ))}
              <button onClick={() => setVoiceMenu(false)} className="mt-1 w-full rounded-xl px-2 py-1.5 text-[12.5px] font-semibold text-muted hover:bg-cream-2">
                Done
              </button>
            </motion.div>
          )}
        </AnimatePresence>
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

export { Bowl };
