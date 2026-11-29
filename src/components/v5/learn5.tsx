"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { track } from "@/lib/track";
import { ART, F } from "./kit5";

function useGate(ok: boolean, onDone?: () => void) {
  const told = useRef(false);
  useEffect(() => {
    if (ok && !told.current) {
      told.current = true;
      onDone?.();
    }
  }, [ok, onDone]);
}

/* ═══════════════ Follow one bite through the body ═══════════════ */

const STOPS = [
  { id: "mouth", name: "Mouth", t: "about a minute", x: 38, y: 18, what: "Chewing breaks food into small pieces, and an enzyme in saliva starts breaking down starch.", so: "Eating slowly gives your body time to notice you're full.", foods: [F("bread")] },
  { id: "stomach", name: "Stomach", t: "2–4 hours", x: 59, y: 50, what: "Acid and enzymes start on protein. Food waits here before moving on — longer when the meal has protein, fat or fiber.", so: "That wait is why some meals keep you full for hours and others don't.", foods: [F("egg"), F("avocado")] },
  { id: "small", name: "Small intestine", t: "3–5 hours", x: 50, y: 67, what: "Most nutrients pass into your blood here. Sugars get through fastest; fat needs help from bile and goes slowest.", so: "Juice or soda reach your blood quickly — there's almost nothing to break down.", foods: [F("orange-juice"), F("salmon")] },
  { id: "large", name: "Large intestine", t: "a day or more", x: 31, y: 69, what: "Water is absorbed, and gut bacteria ferment the fiber you couldn't digest.", so: "Fiber isn't wasted: it feeds the bacteria that live in your gut.", foods: [F("broccoli"), F("black-beans")] },
];
const PATH = [
  [38, 18],
  [46, 22],
  [48, 32],
  [51, 42],
  [59, 50],
  [52, 58],
  [50, 67],
  [40, 72],
  [31, 69],
];
const STOP_AT = [0, 4, 6, 8];

export function BodyJourney({ onDone }: { onDone?: () => void }) {
  const reduce = useReducedMotion();
  const [guess, setGuess] = useState<string | null>(null);
  const [at, setAt] = useState(-1);
  const [seen, setSeen] = useState<Record<string, boolean>>({});
  useGate(!!guess && Object.keys(seen).length >= 4, onDone);
  const pt = at >= 0 ? PATH[STOP_AT[at]] : PATH[0];
  const stop = at >= 0 ? STOPS[at] : null;

  function go(i: number) {
    setAt(i);
    setSeen((s) => ({ ...s, [STOPS[i].id]: true }));
    track({ phase: "learn", screen: "body-journey", event_type: "click", item_id: `journey-${STOPS[i].id}` });
  }

  return (
    <div className="grid w-full items-start gap-6 sm:grid-cols-[minmax(0,280px)_1fr]">
      <div className="relative mx-auto aspect-[655/1100] w-full max-w-[280px]">
        <img src={ART.body} alt="An illustration of the digestive system" className="illus absolute inset-0 h-full w-full" />
        {/* the path the bite has travelled */}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
          <motion.polyline
            points={PATH.map(([x, y]) => `${x},${y}`).join(" ")}
            fill="none"
            stroke="#c8402a"
            strokeWidth="1.2"
            strokeDasharray="1.5 2"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: at < 0 ? 0 : STOP_AT[at] / (PATH.length - 1) }}
            transition={{ duration: reduce ? 0 : 1.1, ease: "easeInOut" }}
          />
        </svg>
        {/* hotspots: tap to guess first, then to visit */}
        {STOPS.map((s, i) => (
          <button
            key={s.id}
            onClick={() => {
              if (!guess) {
                setGuess(s.id);
                track({ phase: "learn", screen: "body-journey", event_type: "answer", item_id: "journey-guess", kc: "digestion_speed", response: s.id, correct: s.id === "small" });
                setTimeout(() => go(0), 300);
              } else go(i);
            }}
            className="group absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${s.x}%`, top: `${s.y}%` }}
            aria-label={guess ? `Go to the ${s.name.toLowerCase()}` : `Guess: ${s.name.toLowerCase()}`}
          >
            <span className={`relative grid h-7 w-7 place-items-center rounded-full border-2 text-[11px] font-bold shadow-md transition-transform group-hover:scale-125 ${at === i ? "border-white bg-red text-white" : seen[s.id] ? "border-white bg-ink text-white" : "border-red bg-white text-red"}`}>
              {i + 1}
              {!seen[s.id] && <span className="absolute inset-0 animate-ping rounded-full border-2 border-red opacity-40" />}
            </span>
          </button>
        ))}
        {/* the bite */}
        <motion.img
          src={F("oatmeal")}
          alt=""
          className="illus pointer-events-none absolute h-9 w-9 -translate-x-1/2 -translate-y-1/2 drop-shadow-md"
          animate={{ left: `${pt[0] + 7}%`, top: `${pt[1] - 4}%`, rotate: at * 80, scale: at < 0 ? 0 : at === 3 ? 0.6 : 1 - at * 0.1, opacity: at < 0 ? 0 : 1 }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 60, damping: 14 }}
        />
      </div>

      <div className="min-h-[300px]">
        {!guess ? (
          <div className="rounded-[22px] bg-cream-2 p-5">
            <p className="text-[17px] font-semibold leading-snug">First, a guess. Tap the spot on the body where you think most nutrients pass into your blood.</p>
            <p className="mt-2 text-[14px] text-muted">Then follow a spoonful of oatmeal from start to finish.</p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {stop && (
              <motion.div key={stop.id} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.25 }} className="rounded-[22px] bg-cream-2 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[12.5px] font-semibold text-red-2">
                      Stop {at + 1} of 4 · {stop.t}
                    </p>
                    <p className="font-display text-[26px] font-bold leading-tight">{stop.name}</p>
                  </div>
                  <div className="flex -space-x-3">
                    {stop.foods.map((f) => (
                      <img key={f} src={f} alt="" className="illus h-12 w-12 object-contain" />
                    ))}
                  </div>
                </div>
                <p className="mt-2 text-[15.5px] leading-relaxed">{stop.what}</p>
                <p className="mt-3 rounded-xl bg-tray px-3 py-2 text-[14.5px] leading-snug">
                  <span className="font-semibold text-red-2">So: </span>
                  {stop.so}
                </p>
                {at === 2 && (
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-3 text-[14px]">
                    You guessed <strong>{STOPS.find((s) => s.id === guess)!.name.toLowerCase()}</strong>. {guess === "small" ? "Right — the small intestine does most of the absorbing." : "Most absorbing happens here, in the small intestine."}
                  </motion.p>
                )}
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex gap-1.5">
                    {STOPS.map((s, i) => (
                      <span key={s.id} className={`h-1.5 rounded-full transition-all ${i === at ? "w-6 bg-red" : seen[s.id] ? "w-2 bg-ink/50" : "w-2 bg-line"}`} />
                    ))}
                  </div>
                  {at < 3 && (
                    <button onClick={() => go(at + 1)} className="btn-primary !px-4 !py-2 !text-[14px]">
                      Next stop
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

/* ═══════════════ Eat about every four hours (Jamie's two days) ═══════════════ */

export function GapDays({ onDone }: { onDone?: () => void }) {
  const [day, setDay] = useState<"gap" | "steady">("gap");
  const [seen, setSeen] = useState<Record<string, boolean>>({ gap: true });
  useGate(Object.keys(seen).length >= 2, onDone);
  const D = {
    gap: {
      meals: [
        { h: 12.5, img: F("burger") },
        { h: 21.5, img: F("spaghetti") },
      ],
      moments: [
        { h: 10.5, img: ART.jamie.tired, t: "10:30 — foggy in class" },
        { h: 17.5, img: ART.jamie.exhausted, t: "5:30 — empty at practice" },
        { h: 23, img: ART.jamie.full, t: "11:00 — too full to sleep" },
      ],
    },
    steady: {
      meals: [
        { h: 8, img: F("oatmeal") },
        { h: 12.5, img: F("sandwich") },
        { h: 16, img: F("banana") },
        { h: 19.5, img: F("salmon") },
      ],
      moments: [
        { h: 10.5, img: ART.jamie.focused, t: "10:30 — focused" },
        { h: 17.5, img: ART.jamie.run, t: "5:30 — fuel for practice" },
        { h: 23, img: ART.jamie.sleep, t: "11:00 — sleeps well" },
      ],
    },
  } as const;
  const cur = D[day];
  const X = (h: number) => ((h - 7) / 17) * 100;
  return (
    <div className="w-full">
      <div className="inline-flex rounded-full bg-cream-2 p-1" role="tablist">
        {(
          [
            ["gap", "Two big meals"],
            ["steady", "Every ~4 hours"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            role="tab"
            aria-selected={day === k}
            onClick={() => {
              setDay(k);
              setSeen((s) => ({ ...s, [k]: true }));
              track({ phase: "learn", screen: "gap-days", event_type: "click", item_id: `gap-${k}` });
            }}
            className={`rounded-full px-4 py-1.5 text-[14px] font-semibold transition-colors ${day === k ? "bg-ink text-white" : "hover:bg-line"}`}
          >
            {l}
          </button>
        ))}
      </div>
      <div className="relative mt-4 h-[230px] rounded-[24px] bg-cream-2">
        <div className="absolute inset-x-3 bottom-10 h-px bg-ink/20" />
        <AnimatePresence mode="popLayout">
          {cur.meals.map((m) => (
            <motion.img key={day + m.h} src={m.img} alt="" className="illus absolute bottom-6 h-12 w-12 -translate-x-1/2 object-contain" style={{ left: `${X(m.h)}%` }} initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0, scale: 0.5 }} transition={{ type: "spring", stiffness: 220, damping: 15 }} />
          ))}
          {cur.moments.map((m, i) => (
            <motion.div key={day + m.t} className="absolute top-2 flex w-[30%] -translate-x-1/2 flex-col items-center" style={{ left: `${Math.min(84, Math.max(16, X(m.h)))}%` }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: 0.15 + i * 0.15 }}>
              <img src={m.img} alt="" className="illus h-28 w-auto object-contain" />
              <span className="mt-0.5 text-center text-[11.5px] font-semibold leading-tight">{m.t}</span>
            </motion.div>
          ))}
        </AnimatePresence>
        <div className="absolute inset-x-0 bottom-1 h-4 text-[10.5px] text-muted">
          {(
            [
              [8, "8am"],
              [12, "noon"],
              [16, "4pm"],
              [20, "8pm"],
              [23, "11pm"],
            ] as const
          ).map(([h, t]) => (
            <span key={t} className="absolute -translate-x-1/2" style={{ left: `${X(h)}%` }}>
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
