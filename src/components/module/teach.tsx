"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { track } from "@/lib/track";
import { coachSay } from "@/lib/coach";

/* ════════════════════════════════════════════════════════════════
   Teaching interactives for big ideas 1–3.
   Each one is something the learner does, not something they read:
   guess first, act, and watch what changes.
   ════════════════════════════════════════════════════════════════ */

/* ---------- small drawn icons for foods we have no photo of ---------- */

export function FoodIcon({ id, className = "h-12 w-12" }: { id: string; className?: string }) {
  const common = { viewBox: "0 0 64 64", className: `illus ${className}`, "aria-hidden": true } as const;
  switch (id) {
    case "tea":
      return (
        <svg {...common}>
          <path d="M14 26h30v12c0 9-7 16-15 16s-15-7-15-16z" fill="#fffdf4" stroke="#2e1b12" strokeWidth="2.4" />
          <path d="M17 30h24v8c0 7-5.5 12-12 12s-12-5-12-12z" fill="#8a4a1c" />
          <path d="M44 30h4a6 6 0 010 12h-4" fill="none" stroke="#2e1b12" strokeWidth="2.4" />
          <path d="M24 12c-2 4 2 6 0 10M32 10c-2 4 2 6 0 10" stroke="#c9b48e" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <ellipse cx="29" cy="57" rx="17" ry="2.6" fill="#2e1b12" opacity=".12" />
        </svg>
      );
    case "coffee":
      return (
        <svg {...common}>
          <path d="M16 22h28l-3 30a4 4 0 01-4 3H23a4 4 0 01-4-3z" fill="#fffdf4" stroke="#2e1b12" strokeWidth="2.4" />
          <path d="M14 18h32v6H14z" fill="#d6c6a3" stroke="#2e1b12" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M20 34h20l-1 9H21z" fill="#8a4a1c" />
        </svg>
      );
    case "orange":
      return (
        <svg {...common}>
          <circle cx="32" cy="34" r="20" fill="#f29a2e" stroke="#2e1b12" strokeWidth="2.4" />
          <path d="M32 14c2-6 8-8 12-6-3 5-8 6-12 6z" fill="#4f7a2b" stroke="#2e1b12" strokeWidth="2" />
          <circle cx="25" cy="28" r="3" fill="#fff" opacity=".45" />
        </svg>
      );
    case "pepper":
      return (
        <svg {...common}>
          <path d="M18 24c0-6 6-8 14-6 8-2 14 0 14 6 0 14-4 30-14 30S18 38 18 24z" fill="#e0402e" stroke="#2e1b12" strokeWidth="2.4" />
          <path d="M32 18c0-6 3-9 7-10" stroke="#4f7a2b" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M24 26c0 10 1 18 4 22" stroke="#fff" strokeWidth="2.5" opacity=".4" fill="none" strokeLinecap="round" />
        </svg>
      );
    case "soymilk":
      return (
        <svg {...common}>
          <path d="M20 16l6-8h12l6 8v38a3 3 0 01-3 3H23a3 3 0 01-3-3z" fill="#fffdf4" stroke="#2e1b12" strokeWidth="2.4" strokeLinejoin="round" />
          <rect x="20" y="28" width="24" height="14" fill="#4f7a2b" />
          <text x="32" y="38.5" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff" fontFamily="system-ui">+Ca</text>
        </svg>
      );
    case "candy":
      return (
        <svg {...common}>
          <rect x="8" y="22" width="48" height="20" rx="4" fill="#6b2f1a" stroke="#2e1b12" strokeWidth="2.4" />
          <path d="M8 26l-4-4M8 38l-4 4M56 26l4-4M56 38l4 4" stroke="#2e1b12" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="16" y="27" width="32" height="10" rx="2" fill="#c8402a" />
          <text x="32" y="34.5" textAnchor="middle" fontSize="7" fontWeight="800" fill="#fff" fontFamily="system-ui">CHOCO</text>
        </svg>
      );
    case "chips":
      return (
        <svg {...common}>
          <path d="M16 10h32l-3 6 3 6v28l-3 6 3 4H16l3-4-3-6V22l3-6z" fill="#f2c230" stroke="#2e1b12" strokeWidth="2.4" strokeLinejoin="round" />
          <ellipse cx="32" cy="36" rx="9" ry="6" fill="#d98a1a" />
          <text x="32" y="22" textAnchor="middle" fontSize="7" fontWeight="800" fill="#6b2f1a" fontFamily="system-ui">CHIPS</text>
        </svg>
      );
    case "butter":
      return (
        <svg {...common}>
          <path d="M10 36l12-14h32L42 36z" fill="#fbe38a" stroke="#2e1b12" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M10 36h32v12H10zM42 36l12-14v12L42 48z" fill="#f6d35f" stroke="#2e1b12" strokeWidth="2.4" strokeLinejoin="round" />
        </svg>
      );
    case "bacon":
      return (
        <svg {...common}>
          <path d="M8 22c8-6 14 6 24 0s16 6 24 0v10c-8 6-14-6-24 0S16 26 8 32z" fill="#c4473a" stroke="#2e1b12" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M10 27c8-5 13 5 22 0s14 5 22 0" stroke="#f3d0b8" strokeWidth="2.6" fill="none" />
          <path d="M8 38c8-6 14 6 24 0s16 6 24 0v8c-8 6-14-6-24 0S16 40 8 46z" fill="#c4473a" stroke="#2e1b12" strokeWidth="2.4" strokeLinejoin="round" />
        </svg>
      );
    case "walnut":
      return (
        <svg {...common}>
          <ellipse cx="32" cy="34" rx="18" ry="16" fill="#b9874f" stroke="#2e1b12" strokeWidth="2.4" />
          <path d="M32 18v32M22 26c4 4 4 12 0 16M42 26c-4 4-4 12 0 16" stroke="#7a4f24" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </svg>
      );
    case "smoothie":
      return (
        <svg {...common}>
          <path d="M18 18h28l-4 36a3 3 0 01-3 3H25a3 3 0 01-3-3z" fill="#f0a3c0" stroke="#2e1b12" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M36 18l6-12" stroke="#c8402a" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M18 18h28" stroke="#2e1b12" strokeWidth="2.4" />
        </svg>
      );
    case "bagel":
      return (
        <svg {...common}>
          <ellipse cx="32" cy="36" rx="22" ry="16" fill="#d9a35b" stroke="#2e1b12" strokeWidth="2.4" />
          <ellipse cx="32" cy="34" rx="7" ry="4.5" fill="#f8f1e4" stroke="#2e1b12" strokeWidth="2" />
          <path d="M18 30c4-6 24-6 28 0" stroke="#fff" strokeWidth="2" opacity=".4" fill="none" />
        </svg>
      );
    case "juice":
      return (
        <svg {...common}>
          <path d="M20 14h24l-3 40a3 3 0 01-3 3H26a3 3 0 01-3-3z" fill="#fffdf4" stroke="#2e1b12" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M22 24h20l-2.4 29a2 2 0 01-2 2H26.4a2 2 0 01-2-2z" fill="#f29a2e" />
        </svg>
      );
    case "lentils":
      return (
        <svg {...common}>
          <path d="M8 30h48c0 14-10 22-24 22S8 44 8 30z" fill="#fffdf4" stroke="#2e1b12" strokeWidth="2.4" />
          <ellipse cx="32" cy="30" rx="24" ry="6" fill="#b5652a" stroke="#2e1b12" strokeWidth="2.4" />
          {[18, 26, 34, 42, 22, 30, 38].map((x, i) => (
            <ellipse key={i} cx={x} cy={i < 4 ? 28 : 32} rx="2.4" ry="1.6" fill="#7a3d14" />
          ))}
        </svg>
      );
    default:
      return null;
  }
}

/** A food: photo when we have one, a drawn icon otherwise. */
export function Food({ img, icon, className = "h-12 w-12" }: { img?: string; icon?: string; className?: string }) {
  if (img) return <img src={img} alt="" className={`illus object-contain ${className}`} />;
  return <FoodIcon id={icon ?? ""} className={className} />;
}

function useGate(ok: boolean, onDone?: () => void) {
  const told = useRef(false);
  useEffect(() => {
    if (ok && !told.current) {
      told.current = true;
      onDone?.();
    }
  }, [ok, onDone]);
}

/* ═══════════════════ 1.1 Macronutrient explorer ═══════════════════ */

const MACROS = [
  {
    id: "carb",
    name: "Carbohydrate",
    color: "var(--carb)",
    becomes: "glucose",
    job: "Your brain's and muscles' fastest fuel. Extra is stored as glycogen in your liver and muscles — but only a small tank.",
    foods: ["/food/rice.webp", "/food/banana.webp", "/food/oatmeal.webp"],
    kcal: 4,
    speed: 0.85,
  },
  {
    id: "protein",
    name: "Protein",
    color: "var(--protein)",
    becomes: "amino acids",
    job: "Building blocks to repair muscle and make enzymes. Digests slowly, so it keeps you full longer.",
    foods: ["/food/chicken.webp", "/food/egg.webp", "/food/tofu.webp"],
    kcal: 4,
    speed: 0.45,
  },
  {
    id: "fat",
    name: "Fat",
    color: "var(--fat)",
    becomes: "fatty acids",
    job: "The most concentrated energy, and the carrier your body needs to absorb vitamins A, D, E and K. Slows digestion the most.",
    foods: ["/food/olive-oil.webp", "/food/avocado.webp", "/food/almonds.webp"],
    kcal: 9,
    speed: 0.25,
  },
  {
    id: "fiber",
    name: "Fiber",
    color: "var(--fiber)",
    becomes: "food for gut bacteria",
    job: "A carbohydrate you can't digest. It slows how fast sugar reaches your blood and feeds the bacteria in your large intestine.",
    foods: ["/food/broccoli.webp", "/food/black-beans.webp", "/food/raspberries.webp"],
    kcal: 0,
    speed: 0,
  },
] as const;

export function MacroExplorer({ onDone }: { onDone?: () => void }) {
  const [open, setOpen] = useState<string>("carb");
  const [seen, setSeen] = useState<Record<string, boolean>>({ carb: true });
  const m = MACROS.find((x) => x.id === open)!;
  useGate(Object.keys(seen).length >= 4, onDone);

  return (
    <div className="w-full">
      <div className="grid grid-cols-4 gap-1.5" role="tablist" aria-label="Macronutrients">
        {MACROS.map((x) => {
          const on = x.id === open;
          return (
            <button
              key={x.id}
              role="tab"
              aria-selected={on}
              onClick={() => {
                setOpen(x.id);
                setSeen((s) => ({ ...s, [x.id]: true }));
                track({ phase: "learn", screen: "macro-explorer", event_type: "click", item_id: `macro-${x.id}` });
              }}
              className={`relative rounded-2xl px-2 py-2.5 text-[13px] font-semibold transition-[background-color,color,transform] active:scale-95 ${on ? "text-white" : "bg-cream-2 hover:bg-line"}`}
              style={on ? { background: x.color } : undefined}
            >
              <span className="sm:hidden">{x.name === "Carbohydrate" ? "Carbs" : x.name}</span>
              <span className="hidden sm:inline">{x.name}</span>
              {!seen[x.id] && <span className="absolute right-1.5 top-1.5 h-2 w-2 animate-pulse rounded-full bg-red" aria-hidden />}
            </button>
          );
        })}
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={m.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22 }}
          className="mt-3 rounded-[22px] bg-cream-2 p-4"
        >
          <div className="flex items-center gap-1">
            {m.foods.map((f, i) => (
              <motion.img
                key={f}
                src={f}
                alt=""
                className="illus h-16 w-16 object-contain"
                initial={{ scale: 0.6, opacity: 0, rotate: -8 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                transition={{ delay: 0.05 + i * 0.07, type: "spring", stiffness: 300, damping: 18 }}
              />
            ))}
            <span className="ml-auto text-right">
              <span className="block font-display text-[30px] font-extrabold leading-none" style={{ color: m.color }}>
                {m.kcal}
              </span>
              <span className="text-[11.5px] text-muted">kcal per gram</span>
            </span>
          </div>
          <p className="mt-3 text-[13px] font-semibold text-muted">
            Digestion breaks it into <span className="text-ink">{m.becomes}</span>
          </p>
          <p className="mt-1 text-[15.5px] leading-snug">{m.job}</p>
          {m.id !== "fiber" ? (
            <div className="mt-3">
              <p className="text-[12px] font-semibold text-muted">How fast it turns into usable energy</p>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-tray">
                <motion.div className="h-full rounded-full" style={{ background: m.color }} initial={{ width: 0 }} animate={{ width: `${m.speed * 100}%` }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} />
              </div>
              <div className="mt-0.5 flex justify-between text-[11px] text-muted">
                <span>slow</span>
                <span>fast</span>
              </div>
            </div>
          ) : (
            <p className="mt-3 rounded-xl bg-tray px-3 py-2 text-[13px] text-muted">Fiber barely gives energy itself — its job is slowing everything else down.</p>
          )}
        </motion.div>
      </AnimatePresence>
      <p className="mt-2 text-[12.5px] text-muted">{Object.keys(seen).length} of 4 opened</p>
    </div>
  );
}

/* ═══════════════════ 1.2 The journey of a bite ═══════════════════ */

const STOPS = [
  { id: "mouth", name: "Mouth", t: "≈ 1 min", x: 50, y: 12, what: "Chewing breaks food into small pieces. An enzyme in saliva starts breaking down starch.", so: "Eating slowly gives your body time to notice you're full." },
  { id: "stomach", name: "Stomach", t: "2–4 hours", x: 62, y: 42, what: "Acid and enzymes start breaking down protein. Food waits here before moving on — longer when the meal has protein, fat or fiber.", so: "That wait is why some meals keep you full for hours and others don't." },
  { id: "small", name: "Small intestine", t: "3–5 hours", x: 46, y: 64, what: "This is where most nutrients pass into your blood. Sugars get through fastest; fat needs help from bile and goes slowest.", so: "Juice or soda reach your blood quickly — there's almost nothing to break down." },
  { id: "large", name: "Large intestine", t: "a day or more", x: 52, y: 84, what: "Water is absorbed, and gut bacteria ferment the fiber you couldn't digest.", so: "Fiber isn't wasted: it feeds the bacteria that live in your gut." },
];

export function DigestionJourney({ onDone }: { onDone?: () => void }) {
  const [guess, setGuess] = useState<string | null>(null);
  const [at, setAt] = useState(0);
  const [seen, setSeen] = useState<Record<string, boolean>>({});
  const reduce = useReducedMotion();
  const stop = STOPS[at];
  useGate(!!guess && Object.keys(seen).length >= 4, onDone);

  function go(i: number) {
    setAt(i);
    setSeen((s) => ({ ...s, [STOPS[i].id]: true }));
    track({ phase: "learn", screen: "journey", event_type: "click", item_id: `journey-${STOPS[i].id}` });
  }

  if (!guess)
    return (
      <div className="w-full rounded-[22px] bg-cream-2 p-5">
        <p className="text-[16px] font-semibold">First, a guess: where do most nutrients pass into your blood?</p>
        <div className="mt-3 grid gap-2">
          {["Stomach", "Small intestine", "Large intestine"].map((g) => (
            <button
              key={g}
              onClick={() => {
                setGuess(g);
                track({ phase: "learn", screen: "journey", event_type: "answer", item_id: "journey-guess", kc: "digestion_speed", response: g, correct: g === "Small intestine" });
                setTimeout(() => go(0), 200);
              }}
              className="rounded-2xl border border-line bg-tray px-4 py-3 text-left text-[15px] font-medium transition-[border-color,transform] hover:border-ink active:scale-[0.99]"
            >
              {g}
            </button>
          ))}
        </div>
      </div>
    );

  return (
    <div className="grid w-full gap-4 sm:grid-cols-[170px_1fr]">
      {/* the body path */}
      <div className="relative mx-auto h-[300px] w-[170px]">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <path d="M50 12 C50 22 50 30 58 38 C70 48 60 56 46 60 C30 64 34 72 50 70 C66 68 62 78 52 86" fill="none" stroke="var(--line)" strokeWidth="5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <motion.path
            d="M50 12 C50 22 50 30 58 38 C70 48 60 56 46 60 C30 64 34 72 50 70 C66 68 62 78 52 86"
            fill="none"
            stroke="var(--red)"
            strokeWidth="5"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: [0.02, 0.36, 0.64, 1][at] }}
            transition={{ duration: reduce ? 0 : 0.8, ease: "easeInOut" }}
          />
        </svg>
        {STOPS.map((s, i) => (
          <button
            key={s.id}
            onClick={() => go(i)}
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 px-2.5 py-1 text-[11.5px] font-semibold shadow-sm transition-[background-color,transform] active:scale-95 ${
              i === at ? "scale-110 border-red bg-red text-white" : seen[s.id] ? "border-ink bg-tray" : "border-line bg-tray hover:border-ink"
            }`}
            style={{ left: `${s.x}%`, top: `${s.y}%` }}
            aria-current={i === at ? "step" : undefined}
          >
            {s.name}
          </button>
        ))}
        {/* the bite */}
        <motion.span
          className="absolute h-5 w-5 rounded-full border-2 border-tray shadow"
          style={{ background: "conic-gradient(var(--carb) 0 40%, var(--protein) 0 70%, var(--fat) 0 85%, var(--fiber) 0)" }}
          animate={{ left: `calc(${stop.x}% + 14px)`, top: `calc(${stop.y}% - 18px)`, rotate: at * 90 }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 90, damping: 14 }}
          aria-hidden
        />
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={stop.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.22 }} className="rounded-[22px] bg-cream-2 p-4">
          <p className="flex items-baseline justify-between gap-2">
            <span className="font-display text-[22px] font-bold">{stop.name}</span>
            <span className="text-[12.5px] text-muted">{stop.t}</span>
          </p>
          <p className="mt-1.5 text-[15px] leading-snug">{stop.what}</p>
          <p className="mt-3 rounded-xl bg-tray px-3 py-2 text-[14px] leading-snug">
            <span className="font-semibold text-red-2">So: </span>
            {stop.so}
          </p>
          {at === 2 && (
            <p className="rise mt-2 text-[13px] text-muted">
              You guessed <strong className="text-ink">{guess}</strong>. {guess === "Small intestine" ? "Right — the small intestine does most of the absorbing." : "Most absorbing happens here, in the small intestine."}
            </p>
          )}
          <div className="mt-3 flex items-center justify-between">
            <span className="text-[12.5px] text-muted">{Object.keys(seen).length} of 4 stops</span>
            {at < 3 && (
              <button onClick={() => go(at + 1)} className="btn-primary !px-4 !py-2 !text-[14px]">
                Next stop
              </button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ═══════════════════ 1.3 Fuel curves ═══════════════════ */

// Illustrative "energy available" over 3 hours (0–180 min), 0–1 scale.
const SNACKS = [
  { id: "soda", name: "A can of soda", icon: "candy", img: "/food/soda.webp", pts: [0.1, 0.85, 0.95, 0.55, 0.2, 0.08, 0.05], line: "Pure sugar reaches your blood fast — then drops, often below where you started." },
  { id: "toast", name: "White toast with jam", img: "/food/bread.webp", pts: [0.1, 0.65, 0.75, 0.5, 0.25, 0.12, 0.08], line: "Refined starch plus sugar: a quick rise and a quick fall." },
  { id: "oats", name: "Oatmeal with milk", img: "/food/oatmeal.webp", pts: [0.1, 0.35, 0.55, 0.6, 0.52, 0.4, 0.28], line: "Fiber from the oats and protein from the milk slow it down." },
  { id: "apple", name: "Apple with peanut butter", img: "/food/apple.webp", pts: [0.1, 0.3, 0.45, 0.5, 0.5, 0.45, 0.38], line: "Fiber, fat and protein keep it in your stomach longer: a gentler, longer curve." },
];
const xs = [0, 30, 60, 90, 120, 150, 180];

function curvePath(pts: readonly number[]) {
  const P = pts.map((v, i) => [10 + (xs[i] / 180) * 280, 130 - v * 110] as const);
  let d = `M${P[0][0]},${P[0][1]}`;
  for (let i = 1; i < P.length; i++) {
    const [x0, y0] = P[i - 1];
    const [x1, y1] = P[i];
    const cx = (x0 + x1) / 2;
    d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }
  return d;
}

const SNACK_COLOR: Record<string, string> = { soda: "var(--red)", toast: "var(--carb)", oats: "var(--protein)", apple: "var(--fiber)" };

export function FuelCurve({ onDone }: { onDone?: () => void }) {
  const [guess, setGuess] = useState<string | null>(null);
  const [tried, setTried] = useState<string[]>([]);
  const cur = tried[tried.length - 1];
  const s = SNACKS.find((x) => x.id === cur);
  useGate(!!guess && tried.length >= 2, onDone);

  return (
    <div className="w-full">
      {!guess ? (
        <p className="mb-2 text-[15px] font-semibold">Guess first: which one keeps your energy up the longest?</p>
      ) : (
        <p className="mb-2 text-[15px] font-semibold">Tap a snack to see its curve. Try at least two and compare.</p>
      )}
      <div className="grid grid-cols-2 gap-2">
        {SNACKS.map((x) => {
          const on = cur === x.id;
          const isGuess = guess === x.id;
          return (
            <button
              key={x.id}
              onClick={() => {
                if (!guess) {
                  setGuess(x.id);
                  track({ phase: "learn", screen: "fuel", event_type: "answer", item_id: "fuel-guess", kc: "digestion_speed", response: x.id, correct: x.id === "apple" || x.id === "oats" });
                  return;
                }
                setTried((t) => [...t.filter((y) => y !== x.id), x.id]);
                track({ phase: "learn", screen: "fuel", event_type: "click", item_id: `fuel-${x.id}` });
              }}
              className={`flex items-center gap-2 rounded-2xl border px-2.5 py-2 text-left text-[13.5px] font-semibold leading-tight transition-[border-color,background-color,transform] active:scale-[0.97] ${
                on ? "border-ink bg-tray shadow-[0_4px_14px_-8px_rgba(17,0,0,.5)]" : "border-line bg-tray hover:border-ink/50"
              }`}
            >
              <img src={x.img} alt="" className="illus h-10 w-10 shrink-0 object-contain" />
              <span className="flex-1">{x.name}</span>
              {isGuess && <span className="rounded-full bg-cream-2 px-1.5 py-0.5 text-[10.5px] text-muted">your guess</span>}
              {tried.includes(x.id) && <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: SNACK_COLOR[x.id] }} aria-hidden />}
            </button>
          );
        })}
      </div>
      <div className="mt-3 rounded-[22px] bg-cream-2 p-3">
        <svg viewBox="0 0 300 150" className="w-full" role="img" aria-label="Energy available over three hours">
          {[0, 60, 120, 180].map((m) => (
            <g key={m}>
              <line x1={10 + (m / 180) * 280} x2={10 + (m / 180) * 280} y1={18} y2={132} stroke="var(--line)" strokeWidth="1" />
              <text x={10 + (m / 180) * 280} y={146} textAnchor="middle" fontSize="9" fill="var(--muted)">
                {m === 0 ? "eat" : `${m / 60} h`}
              </text>
            </g>
          ))}
          <line x1="10" x2="290" y1="130" y2="130" stroke="var(--muted)" strokeWidth="1" />
          <text x="12" y="14" fontSize="9" fill="var(--muted)">
            energy available
          </text>
          {tried.map((id) => {
            const x = SNACKS.find((y) => y.id === id)!;
            const latest = id === cur;
            return (
              <motion.path
                key={id}
                d={curvePath(x.pts)}
                fill="none"
                stroke={SNACK_COLOR[id]}
                strokeWidth={latest ? 3.5 : 2}
                strokeLinecap="round"
                opacity={latest ? 1 : 0.35}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: latest ? 1.1 : 0, ease: "easeInOut" }}
              />
            );
          })}
          {!tried.length && (
            <text x="150" y="78" textAnchor="middle" fontSize="11" fill="var(--muted)">
              {guess ? "Tap a snack above" : "Make your guess above"}
            </text>
          )}
        </svg>
        {s && (
          <motion.p key={s.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="px-1 pb-1 text-[14px] leading-snug">
            <strong>{s.name}:</strong> {s.line}
          </motion.p>
        )}
        <p className="px-1 text-[11.5px] text-muted">Simplified illustration of typical patterns, not exact measurements.</p>
      </div>
    </div>
  );
}

/* ═══════════════════ 2.1 Keep or flush: storage sort ═══════════════════ */

const STORE_CARDS = [
  { id: "carb", img: "/food/rice.webp", label: "Carbohydrate", bin: "store" as const, color: "var(--carb)", line: "Stored as glycogen in liver and muscles — a small tank that hard exercise can empty in an hour or two." },
  { id: "fat", img: "/food/avocado.webp", label: "Fat", bin: "store" as const, color: "var(--fat)", line: "Your body can store a lot of fat. Extra energy from any source can end up here." },
  { id: "protein", img: "/food/chicken.webp", label: "Protein", bin: "flush" as const, color: "var(--protein)", line: "There's no spare-protein tank. Extra protein in one meal gets used as energy, not saved for tomorrow's muscles." },
  { id: "b2", img: "/food/milk.webp", label: "Vitamin B2", bin: "flush" as const, color: "#c99a00", line: "Water-soluble: what you don't use leaves in urine — it's what turns urine bright yellow after a vitamin pill." },
  { id: "c", img: "/food/orange.webp", label: "Vitamin C", bin: "flush" as const, color: "#e07a14", line: "Water-soluble: you need it regularly from fruit and vegetables." },
  { id: "a", img: "/food/carrot.webp", label: "Vitamin A", bin: "store" as const, color: "#b4430f", line: "Fat-soluble: stored in your liver. Too much from supplements can build up and cause harm." },
  { id: "d", img: "/food/salmon.webp", label: "Vitamin D", bin: "store" as const, color: "#d9a400", line: "Fat-soluble: stored in your body for a while. Also not something to megadose on your own." },
  { id: "b12", img: "/food/egg.webp", label: "Vitamin B12", bin: "store" as const, color: "#8f1d3a", line: "The exception: water-soluble, but your liver can store years' worth." },
];

export function StorageSort({ onDone }: { onDone?: () => void }) {
  const [placed, setPlaced] = useState<Record<string, "store" | "flush">>({});
  const [checked, setChecked] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const all = STORE_CARDS.every((c) => placed[c.id]);
  const score = STORE_CARDS.filter((c) => placed[c.id] === c.bin).length;
  useGate(checked, onDone);
  const storeRef = useRef<HTMLDivElement>(null);
  const flushRef = useRef<HTMLDivElement>(null);

  function put(id: string, bin: "store" | "flush") {
    if (checked) return;
    setPlaced((p) => ({ ...p, [id]: bin }));
    setSel(null);
    track({ phase: "learn", screen: "storage", event_type: "click", item_id: `storage-${id}`, kc: "storage", response: bin });
  }
  function hitBin(x: number, y: number): "store" | "flush" | null {
    for (const [ref, bin] of [
      [storeRef, "store"],
      [flushRef, "flush"],
    ] as const) {
      const r = ref.current?.getBoundingClientRect();
      if (r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return bin;
    }
    return null;
  }

  const pool = STORE_CARDS.filter((c) => !placed[c.id]);

  return (
    <div className="w-full">
      <p className="mb-2 text-[14.5px] text-muted">Drag each card into a jar, or tap a card then tap a jar.</p>
      {/* pool */}
      <div className="flex min-h-[46px] flex-wrap gap-2 rounded-[18px] border border-dashed border-line p-2">
        {pool.length === 0 && <span className="px-2 py-2 text-[13px] text-muted">All placed.</span>}
        {pool.map((c) => (
          <motion.button
            key={c.id}
            layoutId={`card-${c.id}`}
            drag={!checked}
            dragSnapToOrigin
            whileDrag={{ scale: 1.08, zIndex: 20, boxShadow: "0 12px 24px -10px rgba(17,0,0,.45)" }}
            onDragEnd={(_, info) => {
              const b = hitBin(info.point.x - window.scrollX, info.point.y - window.scrollY);
              if (b) put(c.id, b);
            }}
            onClick={() => setSel(sel === c.id ? null : c.id)}
            className={`flex cursor-grab touch-none items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-[13.5px] font-semibold text-white active:cursor-grabbing ${sel === c.id ? "ring-4 ring-ink/25" : ""}`}
            style={{ background: c.color }}
          >
            <span className="grid h-8 w-8 place-items-center rounded-full bg-white/90">
              <img src={c.img} alt="" className="illus h-7 w-7 object-contain" />
            </span>
            {c.label}
          </motion.button>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        {(
          [
            { bin: "store", title: "Your body stores it", sub: "can go a while without", ref: storeRef },
            { bin: "flush", title: "Use it or lose it", sub: "extra is used up or flushed", ref: flushRef },
          ] as const
        ).map((j) => {
          const inside = STORE_CARDS.filter((c) => placed[c.id] === j.bin);
          return (
            <div
              key={j.bin}
              ref={j.ref}
              onClick={() => sel && put(sel, j.bin)}
              className={`relative min-h-[190px] overflow-hidden rounded-[24px] border-2 p-3 transition-colors ${sel ? "cursor-pointer border-ink" : "border-line"} bg-tray`}
            >
              {/* jar liquid */}
              <motion.div
                className="absolute inset-x-0 bottom-0"
                style={{ background: j.bin === "store" ? "color-mix(in srgb, var(--carb) 18%, transparent)" : "color-mix(in srgb, #4aa3d8 16%, transparent)" }}
                animate={{ height: `${Math.min(100, inside.length * 13)}%` }}
                transition={{ type: "spring", stiffness: 120, damping: 18 }}
              />
              {j.bin === "flush" && checked && (
                <motion.div className="absolute bottom-2 right-3 text-[22px]" animate={{ y: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 1.2 }} aria-hidden>
                  ↓
                </motion.div>
              )}
              <p className="relative text-[14.5px] font-semibold">{j.title}</p>
              <p className="relative text-[12px] text-muted">{j.sub}</p>
              <div className="relative mt-2 flex flex-wrap gap-1.5">
                {inside.map((c) => {
                  const ok = c.bin === j.bin;
                  return (
                    <motion.button
                      key={c.id}
                      layoutId={`card-${c.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!checked) setPlaced((p) => {
                          const n = { ...p };
                          delete n[c.id];
                          return n;
                        });
                      }}
                      className={`flex items-center gap-1 rounded-full py-0.5 pl-0.5 pr-2.5 text-[12.5px] font-semibold text-white ${checked ? (ok ? "ring-2 ring-ok ring-offset-1" : "shake ring-2 ring-wrong ring-offset-1") : ""}`}
                      style={{ background: c.color }}
                      title={checked ? undefined : "Tap to take it back out"}
                    >
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-white/90">
                        <img src={c.img} alt="" className="illus h-5 w-5 object-contain" />
                      </span>
                      {checked && (ok ? "✓ " : "✗ ")}
                      {c.label}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {!checked ? (
        <button
          disabled={!all}
          onClick={() => {
            setChecked(true);
            for (const c of STORE_CARDS) track({ phase: "learn", screen: "storage", event_type: "answer", item_id: `storage-${c.id}`, kc: "storage", response: placed[c.id], correct: placed[c.id] === c.bin, meta: { final: true } });
            coachSay(score === STORE_CARDS.length ? { text: "All eight right. That's not an easy one.", mood: "wow" } : { text: `${score} of 8. Read the red ones — they're the surprises.`, mood: "think" });
          }}
          className="btn-primary mt-3"
        >
          See how your body handles them
        </button>
      ) : (
        <div className="rise mt-3 grid gap-1.5">
          <p className="text-[14.5px] font-semibold">
            {score} of {STORE_CARDS.length} in the right jar.
          </p>
          <ul className="grid gap-1.5">
            {STORE_CARDS.map((c, i) => (
              <motion.li key={c.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="flex gap-2 rounded-xl bg-cream-2 px-3 py-2 text-[13.5px] leading-snug">
                <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c.color }} aria-hidden />
                <span>
                  <strong>{c.label}.</strong> {c.line}
                </span>
              </motion.li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Slide visual: what storage means for your plate. */
export function StorageTakeaways() {
  const rows = [
    { t: "Spread protein through the day", b: "No spare tank, so each meal gives your muscles a fresh supply.", img: ["/food/egg.webp", "/food/chicken.webp", "/food/yogurt.webp"] },
    { t: "Eat B vitamins and vitamin C often", b: "A big dose on Sunday mostly leaves your body by Monday.", img: ["/food/raspberries.webp", "/food/broccoli.webp"] },
    { t: "Don't megadose A or D on your own", b: "They're stored, so too much can build up.", img: [] },
  ];
  return (
    <div className="grid w-full gap-2.5">
      {rows.map((r, i) => (
        <motion.div key={r.t} initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }} className="flex items-center gap-3 rounded-[20px] bg-cream-2 p-3.5">
          <div className="flex shrink-0 -space-x-3">
            {r.img.length ? r.img.map((s) => <img key={s} src={s} alt="" className="illus h-11 w-11 object-contain" />) : <span className="grid h-11 w-11 place-items-center rounded-full bg-tray text-[18px]">💊</span>}
          </div>
          <div>
            <p className="text-[15px] font-semibold">{r.t}</p>
            <p className="text-[13.5px] leading-snug text-muted">{r.b}</p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

/* ═══════════════════ 3.1 Three nutrients (flip cards) ═══════════════════ */

const MICROS = [
  {
    id: "iron",
    name: "Iron",
    color: "#8f1d3a",
    job: "Helps your blood carry oxygen. Low iron can leave you tired and foggy.",
    where: "Meat, fish, poultry; beans, lentils, tofu; iron-fortified cereal.",
    twist: "Iron from meat is absorbed better than iron from plants. Vegetarians need almost twice as much.",
    foods: ["/food/steak.webp", "/food/lentils.webp", "/food/tofu.webp"],
  },
  {
    id: "calcium",
    name: "Calcium",
    color: "#4a6fa5",
    job: "Builds bones and teeth; your muscles and nerves use it every second.",
    where: "Dairy; fortified plant milks; tofu made with calcium.",
    twist: "Spinach has calcium, but you absorb only about 5% of it — milk gives you about 28%.",
    foods: ["/food/milk.webp", "/food/soy-milk.webp", "/food/yogurt.webp"],
  },
  {
    id: "vitd",
    name: "Vitamin D",
    color: "#d9a400",
    job: "Helps your body absorb calcium.",
    where: "Mostly sunlight on your skin; few foods: salmon, egg yolks, fortified milk.",
    twist: "At Pittsburgh's latitude, winter sun from about November to February is too weak for your skin to make it.",
    foods: ["/food/salmon.webp", "/food/egg.webp", "/food/milk.webp"],
  },
];

export function MicroCards({ onDone }: { onDone?: () => void }) {
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  useGate(Object.keys(flipped).length >= 3, onDone);
  return (
    <div className="grid w-full gap-2.5">
      {MICROS.map((m) => {
        const on = !!flipped[m.id];
        return (
          <button
            key={m.id}
            onClick={() => {
              setFlipped((f) => ({ ...f, [m.id]: true }));
              track({ phase: "learn", screen: "micros", event_type: "click", item_id: `micro-${m.id}` });
            }}
            className="group relative text-left [perspective:900px]"
            aria-expanded={on}
          >
            <motion.div animate={{ rotateX: on ? 0 : 0 }} className="rounded-[20px] border border-line bg-tray p-3.5 transition-[border-color,box-shadow] group-hover:border-ink/40">
              <div className="flex items-center gap-3">
                <span className="relative flex h-12 w-[92px] shrink-0 items-center -space-x-4">
                  {m.foods.map((f, k) => (
                    <motion.img key={f} src={f} alt="" className="illus h-12 w-12 object-contain" animate={on ? { y: [0, -6, 0] } : {}} transition={{ delay: k * 0.08, duration: 0.5 }} />
                  ))}
                </span>
                <span className="flex-1">
                  <span className="block text-[15.5px] font-semibold">{m.name}</span>
                  <span className="block text-[13.5px] leading-snug text-muted">{m.job}</span>
                </span>
                {!on && <span className="rounded-full bg-cream-2 px-2.5 py-1 text-[12px] font-semibold">Tap</span>}
              </div>
              <AnimatePresence>
                {on && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} className="overflow-hidden">
                    <p className="mt-2.5 text-[13.5px]">
                      <span className="font-semibold">Where: </span>
                      {m.where}
                    </p>
                    <p className="mt-1.5 rounded-xl px-3 py-2 text-[13.5px] leading-snug" style={{ background: `color-mix(in srgb, ${m.color} 12%, white)` }}>
                      <span className="font-semibold">Surprise: </span>
                      {m.twist}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </button>
        );
      })}
    </div>
  );
}

/* ═══════════════════ 3.2 Absorption lab ═══════════════════ */

type AddOn = { id: string; label: string; icon?: string; img?: string; iron: number; calcium: number; line: string };
const ADD_ONS: AddOn[] = [
  { id: "pepper", label: "Red bell pepper", img: "/food/bell-pepper.webp", iron: 30, calcium: 0, line: "Vitamin C helps you absorb the plant iron in the lentils." },
  { id: "orange", label: "An orange", img: "/food/orange.webp", iron: 25, calcium: 0, line: "More vitamin C — another iron booster." },
  { id: "tea", label: "Black tea with the meal", img: "/food/tea.webp", iron: -30, calcium: 0, line: "Tea (and coffee) at the same meal blocks some plant-iron absorption." },
  { id: "soy", label: "Fortified soy milk", img: "/food/soy-milk.webp", iron: 0, calcium: 40, line: "Fortified plant milk brings calcium close to dairy milk. Shake it — the calcium settles." },
  { id: "almond", label: "Unfortified almond milk", img: "/food/almond-milk.webp", iron: 0, calcium: 3, line: "Without “fortified” on the label, almond milk brings very little calcium." },
  { id: "spinach", label: "A side of spinach", img: "/food/spinach.webp", iron: 4, calcium: 2, line: "Spinach looks like a powerhouse, but oxalate in it locks up most of its iron and calcium." },
];

export function AbsorptionLab({ onDone }: { onDone?: () => void }) {
  const [on, setOn] = useState<Record<string, boolean>>({});
  const [teaLater, setTeaLater] = useState(false);
  const [last, setLast] = useState<AddOn | null>(null);
  const [touches, setTouches] = useState(0);
  useGate(touches >= 3, onDone);

  const iron = useMemo(() => {
    let v = 30;
    for (const a of ADD_ONS) if (on[a.id] && !(a.id === "tea" && teaLater)) v += a.iron;
    return Math.max(8, Math.min(100, v));
  }, [on, teaLater]);
  const calcium = useMemo(() => {
    let v = 12;
    for (const a of ADD_ONS) if (on[a.id]) v += a.calcium;
    return Math.max(4, Math.min(100, v));
  }, [on]);

  function toggle(a: AddOn) {
    setOn((s) => ({ ...s, [a.id]: !s[a.id] }));
    setLast(on[a.id] ? null : a);
    setTouches((t) => t + 1);
    track({ phase: "learn", screen: "absorb-lab", event_type: "click", item_id: `lab-${a.id}`, kc: "absorption", response: !on[a.id] });
  }

  return (
    <div className="grid w-full gap-3 md:grid-cols-[1fr_150px]">
      <div>
        <div className="relative flex items-center justify-center rounded-[22px] bg-cream-2 py-4">
          <img src="/food/plate.webp" alt="" className="illus w-[240px] sm:w-[300px]" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative h-[120px] w-[230px]">
              <span className="absolute left-[18%] top-[8%]">
                <img src="/food/lentils.webp" alt="" className="illus h-20 w-20 object-contain" />
              </span>
              <img src="/food/rice.webp" alt="" className="illus absolute right-[14%] top-[4%] h-20 w-20" />
              <AnimatePresence>
                {ADD_ONS.filter((a) => on[a.id] && !(a.id === "tea" && teaLater)).map((a, i) => (
                  <motion.span
                    key={a.id}
                    className="absolute"
                    style={{ left: `${8 + ((i * 22) % 80)}%`, top: `${46 + (i % 2) * 12}%` }}
                    initial={{ y: -60, opacity: 0, scale: 0.6 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    exit={{ y: -30, opacity: 0, scale: 0.6 }}
                    transition={{ type: "spring", stiffness: 260, damping: 16 }}
                  >
                    <Food img={a.img} icon={a.icon} className="h-11 w-11" />
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>
          </div>
          <span className="absolute left-3 top-2 text-[12.5px] font-semibold text-muted">Lentils and rice</span>
        </div>
        <div className="mt-2 grid gap-1.5 md:hidden" aria-hidden>
          {([["Iron absorbed", iron, "#8f1d3a"], ["Calcium absorbed", calcium, "#4a6fa5"]] as const).map(([l, v, c]) => (
            <div key={l} className="grid grid-cols-[110px_1fr] items-center gap-2 text-[12.5px] font-semibold">
              {l}
              <span className="h-3 overflow-hidden rounded-full bg-cream-2">
                <motion.span className="block h-full rounded-full" style={{ background: c }} animate={{ width: `${v}%` }} transition={{ type: "spring", stiffness: 90, damping: 14 }} />
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {ADD_ONS.map((a) => {
            const v = !!on[a.id];
            return (
              <button
                key={a.id}
                onClick={() => toggle(a)}
                aria-pressed={v}
                className={`flex items-center gap-2 rounded-2xl border px-2 py-1.5 text-left text-[12.5px] font-semibold leading-tight transition-[border-color,background-color,transform] active:scale-95 ${
                  v ? "border-ink bg-tray" : "border-line bg-tray/70 hover:border-ink/50"
                }`}
              >
                <Food img={a.img} icon={a.icon} className="h-8 w-8 shrink-0" />
                <span className="flex-1">{a.label}</span>
                <span className={`grid h-4 w-4 place-items-center rounded-full text-[10px] ${v ? "bg-ink text-white" : "border border-line"}`}>{v ? "✓" : "+"}</span>
              </button>
            );
          })}
        </div>
        {on.tea && (
          <motion.label initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="mt-2 flex cursor-pointer items-center gap-2 rounded-xl bg-cream-2 px-3 py-2 text-[13.5px]">
            <input type="checkbox" className="sr-only" checked={teaLater} onChange={() => {
              setTeaLater(!teaLater);
              setTouches((t) => t + 1);
              track({ phase: "learn", screen: "absorb-lab", event_type: "click", item_id: "lab-tea-later", kc: "absorption", response: !teaLater });
            }} />
            <span className={`mark square ${teaLater ? "on" : ""}`} aria-hidden />
            Move the tea to between meals
          </motion.label>
        )}
        <div className="mt-2 min-h-[46px]" aria-live="polite">
          <AnimatePresence mode="wait">
            {(last || teaLater) && (
              <motion.p key={(last?.id ?? "") + teaLater} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-xl bg-tray px-3 py-2 text-[13.5px] leading-snug ring-1 ring-line">
                {teaLater && on.tea && (!last || last.id === "tea") ? "Tea between meals doesn't get in the way. Iron is back up." : last?.line}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
      <div className="hidden gap-3 md:grid md:grid-cols-1">
        <Gauge label="Iron absorbed" value={iron} color="#8f1d3a" />
        <Gauge label="Calcium absorbed" value={calcium} color="#4a6fa5" />
        <p className="text-[11.5px] leading-snug text-muted">Simplified model showing the direction of each effect, not exact amounts.</p>
      </div>
    </div>
  );
}

function Gauge({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-end gap-3 rounded-[20px] bg-cream-2 p-3 md:flex-col md:items-center">
      <div className="relative h-[120px] w-12 overflow-hidden rounded-full border-2 border-ink/80 bg-tray md:h-[150px]">
        <motion.div className="absolute inset-x-0 bottom-0" style={{ background: color }} animate={{ height: `${value}%` }} transition={{ type: "spring", stiffness: 90, damping: 14 }} />
        <motion.div
          className="absolute inset-x-0 h-2 opacity-40"
          style={{ background: "#fff" }}
          animate={{ bottom: `calc(${value}% - 4px)` }}
          transition={{ type: "spring", stiffness: 90, damping: 14 }}
        />
      </div>
      <p className="text-[12.5px] font-semibold leading-tight md:text-center">{label}</p>
    </div>
  );
}

export { coachSay };
