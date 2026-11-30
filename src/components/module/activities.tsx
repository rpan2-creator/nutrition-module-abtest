"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FOODS, Food } from "@/content/foods";
import { MACRO, Macro } from "@/content/kcs";
/** Everyone in the A/B study gets the predict-first version; "told" is kept only for reuse. */
type Condition = "predict" | "told";
import { track } from "@/lib/track";

/* ═════════════ Energy ═════════════ */

const SAM = { age: 20, heightCm: 170, weightKg: 65 };
export const ACTIVITY = [
  { factor: 1.2, label: "Mostly sitting", example: "classes and studying, little walking" },
  { factor: 1.375, label: "Lightly active", example: "walking across campus, light exercise 1–3 days a week" },
  { factor: 1.55, label: "Moderately active", example: "exercise 3–5 days a week" },
  { factor: 1.725, label: "Very active", example: "hard training 6–7 days a week" },
  { factor: 1.9, label: "Extremely active", example: "twice-a-day training or a physical job" },
];
const bmr = (sex: "f" | "m") => 10 * SAM.weightKg + 6.25 * SAM.heightCm - 5 * SAM.age + (sex === "m" ? 5 : -161);
const r10 = (n: number) => Math.round(n / 10) * 10;

/** Animated stacked bar of daily energy use. Used inside a Learn slide. */
export function TdeeBar() {
  const parts = [
    { name: "Basal metabolism (BMR)", share: 64, color: "var(--ink)", body: "Breathing, heartbeat, staying warm — the energy used at complete rest." },
    { name: "Physical activity", share: 26, color: "var(--red)", body: "Walking to class, training, everything you do. Changes most day to day." },
    { name: "Digesting food", share: 10, color: "var(--carb)", body: "About a tenth goes to digesting what you eat." },
  ];
  return (
    <div className="w-full">
      <div className="flex h-16 w-full overflow-hidden rounded-2xl" role="img" aria-label="BMR about 64%, activity about 26%, digestion about 10%">
        {parts.map((p, i) => (
          <motion.div key={p.name} initial={{ width: 0 }} animate={{ width: `${p.share}%` }} transition={{ delay: 0.2 + i * 0.4, duration: 0.7 }} className="flex items-center justify-center text-[15px] font-bold text-white" style={{ background: p.color }}>
            {p.share}%
          </motion.div>
        ))}
      </div>
      <div className="mt-4 grid gap-2">
        {parts.map((p) => (
          <div key={p.name} className="flex gap-3 text-[14px] leading-snug">
            <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ background: p.color }} />
            <span>
              <strong>{p.name}.</strong> <span className="text-muted">{p.body}</span>
            </span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[12.5px] text-muted">Typical shares for a moderately active student; they vary by person.</p>
    </div>
  );
}

export function Estimator({ onDone }: { onDone: () => void }) {
  const [sex, setSex] = useState<"f" | "m">("f");
  const [level, setLevel] = useState(1);
  const moves = useRef(0);
  const b = bmr(sex);
  const t = b * ACTIVITY[level].factor;
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
      <div className="rounded-[28px] bg-tray p-6 sm:p-8">
        <p className="text-[15px] text-muted">Meet Sam, a fictional 20-year-old student: 170 cm, 65 kg.</p>
        <div className="mt-4 inline-flex rounded-full bg-cream-2 p-1 text-[14px]" role="radiogroup" aria-label="Which equation">
          {(["f", "m"] as const).map((s) => (
            <button key={s} role="radio" aria-checked={sex === s} onClick={() => { setSex(s); track({ phase: "learn", screen: "energy-try", event_type: "click", item_id: "estimator-sex", kc: "tdee_calc", response: s }); }} className={`rounded-full px-4 py-1.5 font-medium ${sex === s ? "bg-ink text-white" : "text-muted"}`}>
              {s === "f" ? "Female equation" : "Male equation"}
            </button>
          ))}
        </div>
        <p className="mt-6 text-[13px] font-semibold text-muted">Step 1 · BMR (Mifflin–St Jeor)</p>
        <p className="mt-1 font-mono text-[14px] leading-relaxed">
          10 × 65 + 6.25 × 170 − 5 × 20 {sex === "m" ? "+ 5" : "− 161"} = <strong className="font-display text-[24px]">{Math.round(b).toLocaleString()} kcal</strong>
        </p>
        <p className="mt-6 text-[13px] font-semibold text-muted">Step 2 · Choose Sam&rsquo;s activity</p>
        <div className="mt-3 grid grid-cols-5 gap-1.5">
          {ACTIVITY.map((a, i) => (
            <button key={a.factor} onClick={() => { setLevel(i); moves.current++; track({ phase: "learn", screen: "energy-try", event_type: "slider", item_id: "estimator-activity", kc: "tdee_calc", response: a.factor }); if (moves.current >= 2) onDone(); }} aria-pressed={level === i} className={`rounded-xl px-1 py-2 text-[12px] font-semibold leading-tight ${level === i ? "bg-red text-white" : "bg-cream-2"}`}>
              ×{a.factor}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[14px]">
          <strong>{ACTIVITY[level].label}</strong> — {ACTIVITY[level].example}
        </p>
      </div>
      <div className="flex flex-col justify-center rounded-[28px] bg-night p-6 text-[#f8f1e4]">
        <p className="text-[13px] text-[#f8f1e4]/60">Estimated daily energy use</p>
        <motion.p key={`${sex}-${level}`} initial={{ opacity: 0.3, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="font-display mt-2 text-[40px] font-extrabold leading-none">
          {r10(t * 0.9).toLocaleString()}–{r10(t * 1.1).toLocaleString()}
        </motion.p>
        <p className="mt-1 text-[14px] text-[#f8f1e4]/70">kcal per day</p>
        <p className="mt-5 text-[13px] leading-relaxed text-[#f8f1e4]/60">A range on purpose: equations can be off by 10% or more for one person. Try at least two activity levels.</p>
      </div>
    </div>
  );
}

export function BmiScale() {
  const v = SAM.weightKg / (SAM.heightCm / 100) ** 2;
  const bands = [
    { label: "< 18.5", name: "Underweight", from: 15, to: 18.5, c: "#f3f0d6" },
    { label: "18.5–24.9", name: "Healthy weight", from: 18.5, to: 25, c: "#f6c9bd" },
    { label: "25–29.9", name: "Overweight", from: 25, to: 30, c: "#f3f0d6" },
    { label: "30+", name: "Obesity", from: 30, to: 35, c: "#e7e1c8" },
  ];
  return (
    <div className="w-full">
      <p className="font-display text-[44px] font-extrabold leading-none">
        {v.toFixed(1)} <span className="text-[16px] font-semibold text-muted">Sam&rsquo;s BMI</span>
      </p>
      <div className="relative mt-4 flex h-12 overflow-hidden rounded-xl text-[12px] font-semibold">
        {bands.map((b) => (
          <div key={b.name} className="flex items-center justify-center" style={{ width: `${((b.to - b.from) / 20) * 100}%`, background: b.c }}>
            {b.label}
          </div>
        ))}
        <motion.div initial={{ left: "0%" }} animate={{ left: `${((v - 15) / 20) * 100}%` }} transition={{ duration: 1 }} className="absolute top-0 h-full w-1.5 -translate-x-1/2 rounded bg-ink" />
      </div>
      <div className="mt-1 flex text-[11.5px] text-muted">
        {bands.map((b) => (
          <div key={b.name} className="text-center" style={{ width: `${((b.to - b.from) / 20) * 100}%` }}>
            {b.name}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═════════════ Portions ═════════════ */

const HANDS = [
  { key: "fist", img: "/food/hand-fist.webp", name: "Your fist", amount: "≈ 1 cup", uses: "Cooked rice or pasta, cereal, raw vegetables, a glass of milk", food: "/food/rice.webp" },
  { key: "cupped", img: "/food/hand-cupped.webp", name: "A cupped palm", amount: "≈ ½ cup", uses: "Cooked grains, beans, fruit, starchy sides", food: "/food/black-beans.webp" },
  { key: "palm", img: "/food/hand-palm.webp", name: "Your open palm", amount: "≈ 3 oz", uses: "Cooked meat, fish, poultry, tofu — palm only, no fingers", food: "/food/salmon.webp" },
  { key: "thumb", img: "/food/hand-thumb.webp", name: "Your thumb", amount: "≈ 1 tbsp", uses: "Peanut butter, salad dressing, oil, butter", food: "/food/peanut-butter.webp" },
];

export function HandCards({ onDone }: { onDone?: () => void }) {
  /** Cards opened at least once (drives the gate and the one-time log). */
  const [open, setOpen] = useState<string[]>([]);
  /** Cards showing their back right now; tapping again turns a card back over. */
  const [flipped, setFlipped] = useState<string[]>([]);
  useEffect(() => {
    if (open.length === HANDS.length) onDone?.();
  }, [open, onDone]);
  return (
    <div className="grid w-full grid-cols-2 gap-3">
      {HANDS.map((h, i) => {
        const isOpen = flipped.includes(h.key);
        return (
          <motion.button
            key={h.key}
            initial={{ opacity: 0, y: 30, rotate: (i - 1.5) * 5 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ delay: i * 0.1, type: "spring", stiffness: 140, damping: 15 }}
            onClick={() => {
              setFlipped((f) => (f.includes(h.key) ? f.filter((k) => k !== h.key) : [...f, h.key]));
              if (open.includes(h.key)) return; // already counted and logged the first time
              setOpen((o) => [...o, h.key]);
              track({ phase: "learn", screen: "hands", event_type: "click", item_id: `hand-${h.key}`, kc: "portion_estimation" });
            }}
            aria-expanded={isOpen}
            className="relative min-h-48 text-left [perspective:1000px]"
          >
            <motion.div className="relative grid h-full min-h-48 [transform-style:preserve-3d]" animate={{ rotateY: isOpen ? 180 : 0 }} transition={{ type: "spring", stiffness: 120, damping: 15 }}>
              <div className="flex flex-col justify-between rounded-[22px] bg-night p-4 text-[#f8f1e4] [backface-visibility:hidden] [grid-area:1/1]">
                <img src={h.img} alt="" className="illus h-24 w-24 self-center" />
                <div>
                  <p className="font-display text-[19px] font-bold leading-tight">{h.name}</p>
                  <p className="text-[12px] text-[#f8f1e4]/60">Tap to open</p>
                </div>
              </div>
              <div className="flex flex-col rounded-[22px] bg-tray p-4 ring-1 ring-line [backface-visibility:hidden] [transform:rotateY(180deg)] [grid-area:1/1]">
                <div className="flex items-center justify-between">
                  <p className="font-display text-[28px] font-extrabold leading-none text-red">{h.amount}</p>
                  <img src={h.food} alt="" className="illus h-14 w-14" />
                </div>
                <p className="mt-auto text-[13px] leading-snug">{h.uses}</p>
                <p className="mt-1.5 text-[11.5px] text-muted">Tap to turn back</p>
              </div>
            </motion.div>
          </motion.button>
        );
      })}
    </div>
  );
}

/**
 * Count portions with hand units, then convert. The hand guide is behind a button, so the
 * learner first tries to recall it. A wrong first pick gets a hint and a second try;
 * the feedback shows the worked calculation only (no calories or grams).
 */
export function PortionCounter({ onDone }: { onDone: () => void }) {
  const tasks = [
    { id: "rice", food: FOODS.rice, hand: "/food/hand-fist.webp", ask: "A scoop of cooked white rice is about 2 fists.", unit: "fists", per: "1 fist ≈ 1 cup", each: "1 cup", count: 2, options: ["½ cup", "1 cup", "2 cups", "4 cups"], correct: "2 cups" },
    { id: "salmon", food: FOODS.salmon, hand: "/food/hand-palm.webp", ask: "A piece of cooked salmon is about 2 palms.", unit: "palms", per: "1 palm ≈ 3 oz", each: "3 oz", count: 2, options: ["2 oz", "3 oz", "6 oz", "12 oz"], correct: "6 oz" },
    { id: "pb", food: FOODS.pb, hand: "/food/hand-thumb.webp", ask: "A scoop of peanut butter is about 2 thumbs.", unit: "thumbs", per: "1 thumb ≈ 2 tbsp", each: "2 tbsp", count: 2, options: ["1 tsp", "2 tbsp", "4 tbsp", "1 cup"], correct: "4 tbsp" },
  ];
  const [k, setK] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const [guide, setGuide] = useState(false);
  const shownAt = useRef(performance.now());
  const t = tasks[k];
  useEffect(() => {
    if (k >= tasks.length) onDone();
  }, [k, tasks.length, onDone]);
  if (!t) return <p className="rounded-2xl bg-tray p-5">Nice — you can now size a plate without a scale.</p>;
  const right = pick === t.correct;
  const final = !!pick && (right || tries >= 2);

  return (
    <div className="grid gap-8 rounded-[28px] bg-tray p-6 sm:p-8 lg:grid-cols-[240px_1fr] lg:items-start">
      <div className="relative mx-auto flex h-52 w-60 items-end justify-center">
        <img src={t.food.img} alt="" className="illus absolute top-0 h-36 w-36" />
        <div className="relative flex gap-1">
          {Array.from({ length: t.count }).map((_, i) => (
            <motion.img key={`${t.id}-${i}`} src={t.hand} alt="" className="illus h-20 w-20" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 + i * 0.2 }} />
          ))}
        </div>
      </div>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[13px] font-medium text-muted">
            {k + 1} of {tasks.length}
          </p>
          <button
            type="button"
            onClick={() => {
              setGuide((g) => !g);
              track({ phase: "learn", screen: "portions-try", event_type: "click", item_id: `portion-${t.id}-guide`, meta: { open: !guide } });
            }}
            aria-expanded={guide}
            className="flex items-center gap-1.5 rounded-full border border-line bg-porcelain px-3 py-1 text-[13px] font-semibold transition-colors hover:border-ink"
          >
            <img src={t.hand} alt="" className="illus h-5 w-5" />
            {guide ? t.per : "Show the hand guide"}
          </button>
        </div>
        <p className="font-display mt-2 text-[24px] font-bold leading-tight">
          {t.ask} Roughly how much is that?
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {t.options.map((o) => {
            const isCorrect = o === t.correct;
            const mine = o === pick;
            return (
              <button
                key={o}
                disabled={!!pick}
                aria-pressed={mine}
                onClick={() => {
                  const n = tries + 1;
                  setPick(o);
                  setTries(n);
                  track({ phase: "learn", screen: "portions-try", event_type: "answer", item_id: `portion-${t.id}`, kc: "portion_estimation", response: o, correct: o === t.correct, attempt: n, duration_ms: performance.now() - shownAt.current, meta: { guide_open: guide } });
                }}
                className={`flex min-h-[64px] flex-col items-center justify-center whitespace-nowrap rounded-2xl border-2 px-2 py-2 text-[16px] font-semibold transition-[border-color,transform] duration-150 active:scale-[0.97] ${
                  final ? (isCorrect ? "border-ok bg-ok-tint pop" : mine ? "border-wrong bg-wrong-tint text-red" : "border-line opacity-50") : mine ? "border-wrong bg-wrong-tint text-red" : pick ? "border-line opacity-50" : "border-line hover:border-ink"
                }`}
              >
                {o}
                {final && isCorrect && <span className="text-[12px] font-medium">✓ Correct</span>}
                {pick && mine && !isCorrect && <span className="text-[12px] font-medium">✗ Your pick</span>}
              </button>
            );
          })}
        </div>

        {pick && !final && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rise mt-5 rounded-2xl bg-wrong-tint p-4 text-[15px]" role="status">
            <p className="font-semibold">Not quite — try once more.</p>
            <p className="mt-1">How much is one {t.unit.replace(/s$/, "")}? Open the hand guide if you need it.</p>
            <button
              onClick={() => {
                setPick(null);
                shownAt.current = performance.now();
              }}
              className="btn-primary mt-3"
            >
              Try again
            </button>
          </motion.div>
        )}

        {final && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-5 grid gap-3 border-t border-line pt-4" role="status">
            <p className="text-[15px] font-semibold">{right ? "Right." : "Here's the answer."}</p>
            <div className="flex flex-wrap items-center gap-2 text-[16px]">
              <span className="w-24 text-[13px] text-muted">The math</span>
              <span className="flex">
                {Array.from({ length: t.count }).map((_, i) => (
                  <img key={i} src={t.hand} alt="" className="illus h-8 w-8" />
                ))}
              </span>
              <span>
                {t.count} {t.unit} × {t.each} = <strong>{t.correct}</strong>
              </span>
            </div>
          </motion.div>
        )}

        <div className="mt-5 flex min-h-[40px] items-center justify-end">
          {final ? (
            <button
              onClick={() => {
                setK(k + 1);
                setPick(null);
                setTries(0);
                setGuide(false);
                shownAt.current = performance.now();
              }}
              className="btn-primary"
            >
              {k + 1 < tasks.length ? "Next" : "Finish"}
            </button>
          ) : (
            !pick && <span className="text-[13px] text-muted">Pick the amount you think is closest.</span>
          )}
        </div>
      </div>
    </div>
  );
}

/* Two plates, same food; one cooked in oil */
const PLATE_A = [
  { name: "Rice, 1 fist", kcal: 205, color: "var(--carb)" },
  { name: "Chicken, 1 palm", kcal: 140, color: "var(--protein)" },
  { name: "Broccoli, 1 fist", kcal: 55, color: "var(--fiber)" },
];
const PLATE_B = [...PLATE_A, { name: "Olive oil, 2 tbsp", kcal: 240, color: "var(--fat)" }];
const sum = (r: { kcal: number }[]) => r.reduce((a, b) => a + b.kcal, 0);

function MiniPlate({ oil, label }: { oil: boolean; label: string }) {
  return (
    <div className="rounded-[24px] border border-line bg-porcelain p-4 text-center">
      <p className="font-display text-[18px] font-bold">{label}</p>
      <div className="relative mx-auto mt-2 h-40 w-60">
        <img src="/food/plate.webp" alt="" className="illus absolute inset-x-0 bottom-0 w-full" />
        <img src="/food/rice.webp" alt="" className="illus absolute left-6 top-6 h-20 w-20" />
        <img src="/food/chicken.webp" alt="" className="illus absolute right-6 top-5 h-20 w-20" />
        <img src="/food/broccoli.webp" alt="" className="illus absolute left-1/2 top-14 h-16 w-16 -translate-x-1/2" />
        {oil && <img src="/food/olive-oil.webp" alt="" className="illus absolute -right-2 bottom-2 h-16 w-16 rotate-[25deg]" />}
      </div>
      <p className="mt-1 text-[13px] text-muted">{oil ? "Stir-fried in about 2 tbsp olive oil" : "Steamed, no added oil"}</p>
    </div>
  );
}

export function OilPlates({ condition, onDone }: { condition: Condition; onDone: () => void }) {
  const [guess, setGuess] = useState<string | null>(null);
  const [shown, setShown] = useState(condition === "told");
  const shownAt = useRef(performance.now());
  useEffect(() => {
    if (condition === "told") onDone();
  }, [condition, onDone]);
  const max = sum(PLATE_B);
  return (
    <div className="rounded-[28px] bg-tray p-6 sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <MiniPlate oil={false} label="Plate A" />
        <MiniPlate oil label="Plate B" />
      </div>
      {condition === "predict" && !shown && (
        <div className="mt-6 max-w-xl">
          <p className="font-display text-[22px] font-bold">Predict: how much more energy is on Plate B?</p>
          <div className="mt-3 grid gap-2">
            {[
              ["same", "About the same — you can barely see the oil"],
              ["little", "A little more, maybe 50 kcal"],
              ["lot", "A lot more, around 200–250 kcal"],
            ].map(([id, t]) => (
              <button key={id} onClick={() => setGuess(id)} aria-pressed={guess === id} className={`rounded-2xl border-2 px-4 py-3 text-left text-[15px] ${guess === id ? "border-ink bg-cream-2 font-semibold" : "border-line bg-tray hover:border-ink"}`}>
                {t}
              </button>
            ))}
          </div>
          <button disabled={!guess} onClick={() => { track({ phase: "learn", screen: "oil-try", event_type: "answer", item_id: "oil-predict", kc: "energy_density", response: guess, correct: guess === "lot", attempt: 1, duration_ms: performance.now() - shownAt.current }); setShown(true); onDone(); }} className="btn-primary mt-4">
            Reveal the energy
          </button>
        </div>
      )}
      <AnimatePresence>
        {shown && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-8 rounded-[24px] bg-cream-2 p-6">
            {[
              ["Plate A", PLATE_A],
              ["Plate B", PLATE_B],
            ].map(([l, rows]) => (
              <div key={l as string} className="mb-4">
                <div className="flex justify-between text-[15px]">
                  <strong>{l as string}</strong>
                  <span className="tabular-nums text-muted">≈ {sum(rows as typeof PLATE_A)} kcal</span>
                </div>
                <div className="mt-2 flex h-8 gap-[2px] overflow-hidden rounded-lg">
                  {(rows as typeof PLATE_A).map((r, i) => (
                    <motion.div key={r.name} title={`${r.name}: about ${r.kcal} kcal`} initial={{ width: 0 }} animate={{ width: `${(r.kcal / max) * 100}%` }} transition={{ delay: i * 0.15 }} style={{ background: r.color }} />
                  ))}
                </div>
              </div>
            ))}
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
              {PLATE_B.map((r) => (
                <span key={r.name} className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: r.color }} />
                  {r.name} ≈ {r.kcal}
                </span>
              ))}
            </div>
            <p className="mt-4 text-[15px] leading-relaxed">
              {condition === "predict" && guess ? (guess === "lot" ? "You spotted it. " : "Most people underestimate this. ") : ""}
              Plate B ≈ {sum(PLATE_B)} kcal, about {sum(PLATE_B) - sum(PLATE_A)} kcal more than Plate A.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ═════════════ Plates and snacks ═════════════ */

export function PlateModelVisual() {
  const R = 92;
  const arc = (a: number, b: number) => {
    const a0 = (a - 0.25) * 2 * Math.PI, a1 = (b - 0.25) * 2 * Math.PI;
    return `M100 100 L${100 + R * Math.cos(a0)} ${100 + R * Math.sin(a0)} A${R} ${R} 0 ${b - a > 0.5 ? 1 : 0} 1 ${100 + R * Math.cos(a1)} ${100 + R * Math.sin(a1)} Z`;
  };
  const slices = [
    { a: 0, b: 0.5, c: "var(--fiber)", l: "Vegetables & fruit", img: "/food/broccoli.webp", pos: "right-2 top-14" },
    { a: 0.5, b: 0.75, c: "var(--carb)", l: "Whole grains", img: "/food/quinoa.webp", pos: "left-4 bottom-6" },
    { a: 0.75, b: 1, c: "var(--protein)", l: "Protein", img: "/food/salmon.webp", pos: "left-4 top-4" },
  ];
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative h-64 w-64">
        <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" role="img" aria-label="Plate: half vegetables and fruit, a quarter whole grains, a quarter protein, plus some healthy fat">
          <circle cx="100" cy="100" r="99" fill="white" stroke="var(--line)" />
          {slices.map((s, i) => (
            <motion.path key={s.l} d={arc(s.a, s.b)} fill={s.c} fillOpacity={0.85} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.15 + i * 0.2 }} style={{ transformOrigin: "100px 100px" }} />
          ))}
          <circle cx="100" cy="100" r="99" fill="none" stroke="white" strokeWidth="5" />
        </svg>
        {slices.map((s) => (
          <img key={s.l} src={s.img} alt="" className={`illus absolute h-[4.5rem] w-[4.5rem] ${s.pos}`} />
        ))}
        <img src="/food/avocado.webp" alt="" className="illus absolute -bottom-2 -right-2 h-14 w-14" />
      </div>
      <ul className="grid grid-cols-2 gap-x-5 gap-y-1.5 text-[13.5px]">
        {[
          { c: "var(--fiber)", l: "Vegetables & fruit", v: "½" },
          { c: "var(--carb)", l: "Whole grains", v: "¼" },
          { c: "var(--protein)", l: "Protein", v: "¼" },
          { c: "var(--fat)", l: "Healthy fat", v: "some" },
        ].map((x) => (
          <li key={x.l} className="flex items-center gap-2">
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: x.c }} />
            <span>
              {x.l} <span className="text-muted">· {x.v}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const ADDONS: { id: string; food: Food; label: string; effect: "add" | "remove" }[] = [
  { id: "chicken", food: FOODS.chicken, label: "Add a palm of chicken", effect: "add" },
  { id: "beans", food: FOODS.beans, label: "Add ½ cup black beans", effect: "add" },
  { id: "broccoli", food: FOODS.broccoli, label: "Add a fist of broccoli", effect: "add" },
  { id: "removepasta", food: FOODS.pasta, label: "Remove the pasta", effect: "remove" },
  { id: "soda", food: FOODS.soda, label: "Add a soda", effect: "add" },
  { id: "oil", food: FOODS.oil, label: "Add 2 tbsp more oil", effect: "add" },
];

/** One line of feedback per thing the learner did (or still needs), so the feedback matches the plate they see. */
function plateNotes(chosen: string[]): { ok: boolean; text: string }[] {
  const notes: { ok: boolean; text: string }[] = [];
  const has = (id: string) => chosen.includes(id);
  if (has("chicken")) notes.push({ ok: true, text: "Chicken adds the missing protein (about 26 g)." });
  if (has("beans")) notes.push({ ok: true, text: "Black beans add the missing protein (about 8 g) and some fiber." });
  if (!has("chicken") && !has("beans")) notes.push({ ok: false, text: "Still no real protein source — pasta alone has only a little." });
  if (has("broccoli")) notes.push({ ok: true, text: "Broccoli adds vegetables and fiber, the other missing part of the plate." });
  else notes.push({ ok: false, text: has("beans") ? "Beans bring some fiber, but the plate still has no vegetables." : "Still no vegetables — a fist of broccoli would add them." });
  if (has("removepasta")) notes.push({ ok: false, text: "Removing the pasta takes away the main energy source right before practice." });
  if (has("soda")) notes.push({ ok: false, text: "Soda adds 39 g of added sugar but no missing role." });
  if (has("oil")) notes.push({ ok: false, text: "Extra oil adds about 240 kcal of fat but no missing role." });
  return notes;
}

export function PlateBuilder({ onDone }: { onDone: () => void }) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const shownAt = useRef(performance.now());

  const plate = useMemo(() => {
    const items: Food[] = chosen.includes("removepasta") ? [] : [FOODS.pasta, FOODS.pasta];
    for (const c of chosen) {
      const a = ADDONS.find((x) => x.id === c)!;
      if (a.effect === "add") items.push(c === "oil" ? { ...a.food, kcal: 240, fat: 28 } : a.food);
    }
    return items;
  }, [chosen]);
  const total = plate.reduce((t, f) => ({ kcal: t.kcal + f.kcal, carb: t.carb + f.carb, protein: t.protein + f.protein, fat: t.fat + f.fat, fiber: t.fiber + f.fiber }), { kcal: 0, carb: 0, protein: 0, fat: 0, fiber: 0 });
  const roles = new Set<Macro>(plate.flatMap((f) => f.roles));
  const hasProtein = chosen.includes("chicken") || chosen.includes("beans");
  const good = hasProtein && chosen.includes("broccoli") && !chosen.includes("removepasta") && !chosen.includes("soda");

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div>
        <p className="text-[16px] leading-relaxed text-muted">
          Lunch at 12:30: a big plate of pasta (2 fists) with a little tomato sauce. You have practice at 5 pm. Choose up to <strong className="text-ink">two</strong> changes.
        </p>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {ADDONS.map((a) => {
            const on = chosen.includes(a.id);
            return (
              <button
                key={a.id}
                disabled={checked || (!on && chosen.length >= 2)}
                aria-pressed={on}
                onClick={() => {
                  const next = on ? chosen.filter((x) => x !== a.id) : [...chosen, a.id];
                  setChosen(next);
                  track({ phase: "learn", screen: "plate-try", event_type: "click", item_id: `plate-${a.id}`, kc: "plate_adjust", response: next });
                }}
                className={`flex items-center gap-3 rounded-2xl border bg-tray p-3 text-left text-[15px] transition-[border-color,transform] duration-150 active:scale-[0.98] ${on ? "border-ink ring-2 ring-ink" : "border-line hover:border-muted disabled:opacity-45"}`}
              >
                <img src={a.food.img} alt="" className="illus h-12 w-12" />
                <span className="font-medium">{a.label}</span>
              </button>
            );
          })}
        </div>
        {!checked ? (
          <button
            disabled={chosen.length === 0}
            onClick={() => {
              setChecked(true);
              track({ phase: "learn", screen: "plate-try", event_type: "answer", item_id: "plate-fix", kc: "plate_adjust", response: chosen, correct: good, attempt: 1, duration_ms: performance.now() - shownAt.current });
              onDone();
            }}
            className="btn-primary mt-5"
          >
            Check my plate
          </button>
        ) : (
          <div className={`mt-5 rounded-2xl p-4 text-[15px] leading-relaxed ${good ? "bg-cream-2" : "bg-wrong-tint"}`}>
            <p className="font-semibold">{good ? "A balanced fix." : "Here's what your changes did"}</p>
            <ul className="mt-2 grid gap-1.5">
              {plateNotes(chosen).map((n) => (
                <li key={n.text} className="grid grid-cols-[18px_1fr] gap-1.5">
                  <span aria-hidden className={n.ok ? "text-ink" : "text-red"}>
                    {n.ok ? "✓" : "•"}
                  </span>
                  <span>{n.text}</span>
                </li>
              ))}
            </ul>
            {!good && (
              <p className="mt-2 text-muted">
                Strongest two changes here: a protein (chicken or beans) plus a fist of broccoli — the pasta stays as fuel for practice.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="rounded-[28px] bg-night p-5 text-[#f8f1e4]">
        <div className="relative mx-auto h-44 w-full max-w-[300px]">
          <img src="/food/plate.webp" alt="" className="illus absolute inset-x-0 bottom-0 w-full" />
          <AnimatePresence>
            {plate.map((f, i) => (
              <motion.img
                key={`${f.id}-${i}`}
                src={f.img}
                alt=""
                className="illus absolute h-20 w-20"
                style={{ left: `${12 + ((i * 23) % 62)}%`, top: `${8 + ((i * 37) % 30)}%` }}
                initial={{ y: -60, opacity: 0, scale: 0.6 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: -40, opacity: 0 }}
                transition={{ type: "spring", stiffness: 160, damping: 14 }}
              />
            ))}
          </AnimatePresence>
        </div>
        {/* The roles and protein/fiber only show after "Check my plate", so the panel doesn't give away what's missing. */}
        {checked ? (
          <div className="mt-4 flex flex-wrap gap-1.5" aria-live="polite">
            {(["carb", "protein", "fat", "fiber"] as Macro[]).map((r, i) => (
              <motion.span
                key={r}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: roles.has(r) ? 1 : 0.25, scale: 1 }}
                transition={{ delay: i * 0.08 }}
                className="rounded-full px-2.5 py-1 text-[12px] font-semibold text-white"
                style={{ background: MACRO[r].color }}
              >
                {MACRO[r].label}
              </motion.span>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-[13px] text-[#f8f1e4]/60">Check your plate to see which roles it covers.</p>
        )}
        <div className="mt-4 grid grid-cols-2 gap-2 text-[13px]">
          <div className="rounded-xl bg-white/10 p-2.5">
            <p className="text-[#f8f1e4]/60">Energy</p>
            <p className="font-display text-[22px] font-bold tabular-nums">{Math.round(total.kcal)} kcal</p>
          </div>
          <div className="rounded-xl bg-white/10 p-2.5">
            <p className="text-[#f8f1e4]/60">Protein / Fiber</p>
            <p className="font-display text-[22px] font-bold tabular-nums">
              {checked ? `${Math.round(total.protein)} g / ${Math.round(total.fiber)} g` : "—"}
            </p>
          </div>
        </div>
        <p className="mt-3 text-[12px] text-[#f8f1e4]/50">Typical values; sauce not counted.</p>
      </div>
    </div>
  );
}

const SNACKS = [
  { id: "toast", base: { ...FOODS.bread, name: "Whole-wheat toast" }, need: "protein" as Macro, options: [FOODS.egg, FOODS.granola, FOODS.soda], correct: "egg", why: "Toast is the carbohydrate; an egg adds protein." },
  { id: "jerky", base: FOODS.jerky, need: "carb" as Macro, options: [FOODS.egg, FOODS.apple, FOODS.cheese], correct: "apple", why: "Jerky is mostly protein; an apple adds carbohydrate and fiber." },
  { id: "berries", base: FOODS.raspberries, need: "protein" as Macro, ask: "Which addition brings in the most protein?", options: [FOODS.regular, FOODS.greek, FOODS.almondmilk], correct: "greek", why: "Greek yogurt adds about twice the protein of regular, for the same cup." },
];

export function SnackMatch({ onDone }: { onDone: () => void }) {
  const [k, setK] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const shownAt = useRef(performance.now());
  useEffect(() => {
    if (k >= SNACKS.length) onDone();
  }, [k, onDone]);
  const s = SNACKS[k];
  if (!s) return <p className="rounded-2xl bg-tray p-5">Three balanced snacks.</p>;
  const right = pick === s.correct;
  const final = !!pick && (right || tries >= 2);
  return (
    <div className="rounded-[28px] bg-tray p-6 sm:p-8">
      <p className="text-[13px] font-medium text-muted">
        Snack {k + 1} of {SNACKS.length}
      </p>
      <p className="font-display mt-1 text-[24px] font-bold leading-tight">
        You have {s.base.name.toLowerCase()}. {"ask" in s && s.ask ? s.ask : `Which addition brings in ${MACRO[s.need].label.toLowerCase()}?`}
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <div className="flex flex-col items-center rounded-[22px] bg-cream-2 p-3">
          <img src={s.base.img} alt="" className="illus h-24 w-24" />
          <p className="mt-1 text-[13px] font-semibold">{s.base.name}</p>
        </div>
        <span className="font-display text-[34px] font-bold text-muted">+</span>
        {s.options.map((o) => {
          const isRight = o.id === s.correct;
          const mine = pick === o.id;
          return (
            <motion.button
              key={o.id}
              whileHover={pick ? undefined : { y: -4 }}
              whileTap={pick ? undefined : { scale: 0.96 }}
              disabled={!!pick}
              onClick={() => {
                const n = tries + 1;
                setPick(o.id);
                setTries(n);
                track({ phase: "learn", screen: "snack-try", event_type: "answer", item_id: `snack-${s.id}`, kc: "snack_pairing", response: o.id, correct: isRight, attempt: n, duration_ms: performance.now() - shownAt.current });
              }}
              className={`flex w-36 flex-col items-center rounded-[22px] border p-3 transition-colors ${
                final ? (isRight ? "border-ok bg-ok-tint pop" : mine ? "border-wrong bg-wrong-tint" : "border-line opacity-50") : mine ? "border-wrong bg-wrong-tint" : pick ? "border-line opacity-50" : "border-line hover:border-ink"
              }`}
            >
              <img src={o.img} alt="" className="illus h-20 w-20" />
              <p className="mt-1 text-center text-[13px] font-semibold leading-tight">{o.name}</p>
              {final && <p className="mt-1 text-[12px] text-muted">{o.protein} g protein · {o.carb} g carb</p>}
            </motion.button>
          );
        })}
      </div>
      {pick && !final && (
        <div className="rise mt-5 rounded-2xl bg-wrong-tint p-4 text-[15px]" role="status">
          <p className="font-semibold">Not quite — try once more.</p>
          <p className="mt-1">
            {s.base.name} already brings {s.base.roles.map((r) => MACRO[r].label.toLowerCase()).join(" and ") || "very little"}. Which choice adds {MACRO[s.need].label.toLowerCase()}?
          </p>
          <button
            onClick={() => {
              setPick(null);
              shownAt.current = performance.now();
            }}
            className="btn-primary mt-3"
          >
            Try again
          </button>
        </div>
      )}
      {final && (
        <div className="mt-5" role="status">
          <p className="text-[15px] leading-relaxed">
            <strong>{right ? "Balanced. " : "Here's the answer. "}</strong>
            {s.why}
          </p>
          <button
            onClick={() => {
              setK(k + 1);
              setPick(null);
              setTries(0);
              shownAt.current = performance.now();
            }}
            className="btn-primary mt-3"
          >
            {k + 1 < SNACKS.length ? "Next snack" : "Finish"}
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Faded worked example for energy from grams: the slide showed a full example; here the
 * carbohydrate and protein lines are done and the learner finishes the fat line, then
 * the total. The next practice question is solved alone.
 */
export function FadedCalc({ onDone }: { onDone: () => void }) {
  const [fat, setFat] = useState<number | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const shownAt = useRef(performance.now());
  const FAT_RIGHT = 54;
  const TOTAL_RIGHT = 114;
  const fatOk = fat === FAT_RIGHT;
  const totalOk = total === TOTAL_RIGHT;
  useEffect(() => {
    if (totalOk) onDone();
  }, [totalOk, onDone]);
  const choice = (vals: number[], cur: number | null, right: number, set: (v: number) => void, step: string, locked: boolean) => (
    <div className="mt-2 flex flex-wrap gap-2">
      {vals.map((v) => {
        const on = cur === v;
        return (
          <button
            key={v}
            disabled={locked}
            onClick={() => {
              set(v);
              track({ phase: "learn", screen: "1.2-faded", event_type: "answer", item_id: `faded-${step}`, kc: "energy_calc", response: v, correct: v === right, duration_ms: performance.now() - shownAt.current });
            }}
            className={`min-w-[84px] rounded-xl border-2 px-3 py-2 text-[15px] font-semibold tabular-nums transition-[border-color,transform] duration-150 active:scale-[0.97] ${
              on ? (v === right ? "border-ok bg-ok-tint pop" : "border-wrong bg-wrong-tint text-red") : "border-line bg-porcelain hover:border-ink"
            } disabled:cursor-default`}
          >
            {v} kcal
          </button>
        );
      })}
    </div>
  );
  return (
    <div className="rounded-[28px] bg-tray p-6 sm:p-8">
      <p className="text-[13px] font-semibold text-red">Finish the example</p>
      <p className="mt-1 text-[19px] font-semibold leading-snug">A handful of trail mix has 10 g carbohydrate, 5 g protein, and 6 g fat.</p>
      <div className="mt-4 grid gap-1.5 rounded-2xl bg-cream-2 p-4 font-medium tabular-nums">
        <p>Carbohydrate: 10 g × 4 = 40 kcal</p>
        <p>Protein: 5 g × 4 = 20 kcal</p>
        <p>
          Fat: 6 g × {fatOk ? "9" : <strong>?</strong>} = {fatOk ? <strong>54 kcal</strong> : "?"}
        </p>
      </div>
      <p className="mt-4 text-[15px] font-semibold">How much energy does the fat give?</p>
      {choice([24, 54, 90], fat, FAT_RIGHT, setFat, "fat", fatOk)}
      {fat !== null && !fatOk && <p className="mt-2 text-[14px] text-red">Fat gives about 9 kcal per gram. Try again.</p>}
      {fatOk && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
          <p className="mt-5 text-[15px] font-semibold">Now the total: 40 + 20 + 54 =</p>
          {choice([94, 114, 140], total, TOTAL_RIGHT, setTotal, "total", totalOk)}
          {total !== null && !totalOk && <p className="mt-2 text-[14px] text-red">Add the three lines together. Try again.</p>}
          {totalOk && <p className="mt-3 text-[15px]">114 kcal, and almost half of it is from the fat. Next, try one on your own.</p>}
        </motion.div>
      )}
    </div>
  );
}
