"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { track } from "@/lib/track";
import { coachSay } from "@/lib/coach";
import { Food } from "./teach";

/* ════════════════════════════════════════════════════════════════
   Teaching interactives for big ideas 4–5, the wrap-up and the
   optional nutrient guide.
   ════════════════════════════════════════════════════════════════ */

function useGate(ok: boolean, onDone?: () => void) {
  const told = useRef(false);
  useEffect(() => {
    if (ok && !told.current) {
      told.current = true;
      onDone?.();
    }
  }, [ok, onDone]);
}

/** Sources used across the new parts (fact-checked). */
export const SRC2 = {
  iron: { t: "Iron: Fact Sheet for Consumers", who: "NIH Office of Dietary Supplements", href: "https://ods.od.nih.gov/factsheets/Iron-Consumer/" },
  ironHP: { t: "Iron: Fact Sheet for Health Professionals", who: "NIH Office of Dietary Supplements", href: "https://ods.od.nih.gov/factsheets/Iron-HealthProfessional/" },
  calcium: { t: "Calcium: Fact Sheet for Consumers", who: "NIH Office of Dietary Supplements", href: "https://ods.od.nih.gov/factsheets/Calcium-Consumer/" },
  spinach: { t: "Absorbability of calcium from spinach (Heaney et al., 1988)", who: "American Journal of Clinical Nutrition", href: "https://pubmed.ncbi.nlm.nih.gov/3354496/" },
  vitd: { t: "Vitamin D: Fact Sheet for Consumers", who: "NIH Office of Dietary Supplements", href: "https://ods.od.nih.gov/factsheets/VitaminD-Consumer/" },
  winter: { t: "Influence of season and latitude on vitamin D₃ synthesis (Webb et al., 1988)", who: "J. Clinical Endocrinology & Metabolism", href: "https://pubmed.ncbi.nlm.nih.gov/2839537/" },
  vitamins: { t: "Vitamins", who: "MedlinePlus", href: "https://medlineplus.gov/ency/article/002399.htm" },
  creatine: { t: "Creatine supplementation and exercise performance (review, 2021)", who: "Nutrients", href: "https://pubmed.ncbi.nlm.nih.gov/34199588/" },
  exercise: { t: "Dietary Supplements for Exercise and Athletic Performance", who: "NIH Office of Dietary Supplements", href: "https://ods.od.nih.gov/factsheets/ExerciseAndAthleticPerformance/" },
  dv: { t: "How to Understand and Use the Nutrition Facts Label (%DV: 5% low, 20% high)", who: "U.S. Food and Drug Administration", href: "https://www.fda.gov/food/nutrition-facts-label/how-understand-and-use-nutrition-facts-label" },
  satfat: { t: "Dietary Fats", who: "MedlinePlus", href: "https://medlineplus.gov/dietaryfats.html" },
  water: { t: "Water: How much should you drink every day?", who: "Mayo Clinic", href: "https://www.mayoclinic.org/healthy-lifestyle/nutrition-and-healthy-eating/in-depth/water/art-20044256" },
  waterNASEM: { t: "We all need water for a healthy life – but how much?", who: "American Heart Association", href: "https://www.heart.org/en/news/2018/07/11/we-all-need-water-for-a-healthy-life-but-how-much" },
};

/* ═══════════════════ 4.1 Same calories, different food ═══════════════════ */

const PAIRS = [
  {
    id: "snack",
    q: "Both are about 200 kcal. Which one keeps you full longer and brings more nutrients?",
    a: { name: "A small handful of almonds", amt: "about 28 almonds", img: "/food/almonds.webp", protein: 7, fiber: 4, sugar: 2, extra: "mostly unsaturated fat, vitamin E, magnesium" },
    b: { name: "A milk-chocolate bar", amt: "about 1⅓ oz", img: "/food/chocolate.webp", protein: 3, fiber: 1, sugar: 19, extra: "mostly sugar and saturated fat" },
    best: "a" as const,
    line: "Same energy, but the almonds bring about twice the protein, four times the fiber and a tenth of the sugar — so they last longer.",
  },
  {
    id: "bowl",
    q: "Both are about 200 kcal. Which one is the bigger, more filling snack?",
    a: { name: "A bag of potato chips", amt: "about 1⅓ oz", img: "/food/chips.webp", protein: 2, fiber: 2, sugar: 0, extra: "mostly starch and fat; lots of salt" },
    b: { name: "Greek yogurt with berries", amt: "1 cup plain yogurt, 1 cup raspberries, 1 tsp honey", img: "/food/yogurt.webp", protein: 18, fiber: 8, sugar: 15, extra: "calcium; most of the sugar comes from the fruit and milk" },
    best: "b" as const,
    line: "The yogurt bowl is about four times the volume, with nine times the protein. Calories tell you the energy; they don't tell you what else comes with it.",
  },
];

export function CalorieCompare({ onDone }: { onDone?: () => void }) {
  const [i, setI] = useState(0);
  const [picks, setPicks] = useState<Record<string, "a" | "b">>({});
  const p = PAIRS[i];
  const picked = picks[p.id];
  useGate(Object.keys(picks).length >= PAIRS.length, onDone);

  return (
    <div className="w-full">
      <div className="mb-2 flex items-center gap-1.5">
        {PAIRS.map((x, k) => (
          <span key={x.id} className={`h-1.5 rounded-full transition-all ${k === i ? "w-7 bg-red" : picks[x.id] ? "w-3 bg-ink/50" : "w-3 bg-line"}`} />
        ))}
        <span className="ml-1 text-[12.5px] text-muted">
          Pair {i + 1} of {PAIRS.length}
        </span>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={p.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.22 }}>
          <p className="text-[15px] font-semibold leading-snug">{p.q}</p>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {(["a", "b"] as const).map((k) => {
              const f = p[k];
              const isBest = p.best === k;
              const mine = picked === k;
              return (
                <button
                  key={k}
                  disabled={!!picked}
                  onClick={() => {
                    setPicks((s) => ({ ...s, [p.id]: k }));
                    track({ phase: "learn", screen: "calorie-compare", event_type: "answer", item_id: `cal-${p.id}`, kc: "calorie_density", response: k, correct: isBest });
                  }}
                  className={`relative flex flex-col items-center rounded-[22px] border-2 p-3 text-center transition-[border-color,transform,background-color] enabled:hover:-translate-y-0.5 enabled:active:scale-[0.98] ${
                    picked ? (isBest ? "border-ok bg-ok-tint" : mine ? "border-wrong bg-wrong-tint" : "border-line bg-tray") : "border-line bg-tray enabled:hover:border-ink"
                  }`}
                >
                  <span className="absolute right-2 top-2 rounded-full bg-cream-2 px-2 py-0.5 text-[11px] font-semibold tabular-nums">200 kcal</span>
                  <motion.span animate={picked && isBest ? { scale: [1, 1.15, 1], rotate: [0, -6, 0] } : {}} transition={{ duration: 0.5 }}>
                    <Food img={(f as { img?: string }).img} icon={(f as { icon?: string }).icon} className="h-20 w-20" />
                  </motion.span>
                  <span className="mt-1 text-[14px] font-semibold leading-tight">{f.name}</span>
                  <span className="text-[11.5px] text-muted">{f.amt}</span>
                  {picked && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-2 grid w-full gap-1 text-left">
                      {(
                        [
                          ["Protein", f.protein, 20, "var(--protein)"],
                          ["Fiber", f.fiber, 20, "var(--fiber)"],
                          ["Sugar", f.sugar, 20, "var(--red)"],
                        ] as const
                      ).map(([lab, g, max, c]) => (
                        <div key={lab} className="grid grid-cols-[48px_1fr_30px] items-center gap-1.5 text-[11.5px]">
                          <span className="font-medium">{lab}</span>
                          <span className="h-2 overflow-hidden rounded-full bg-cream-2">
                            <motion.span className="block h-full rounded-full" style={{ background: c }} initial={{ width: 0 }} animate={{ width: `${Math.min(100, (g / max) * 100)}%` }} transition={{ duration: 0.6, delay: 0.15 }} />
                          </span>
                          <span className="text-right tabular-nums">{g} g</span>
                        </div>
                      ))}
                      <span className="mt-0.5 text-[11.5px] leading-snug text-muted">{f.extra}</span>
                    </motion.div>
                  )}
                </button>
              );
            })}
          </div>
          {picked && (
            <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3 rounded-2xl bg-cream-2 px-4 py-3 text-[14.5px] leading-snug">
              <strong>{picked === p.best ? "Yes. " : "Look again. "}</strong>
              {p.line}
            </motion.p>
          )}
          {picked && i < PAIRS.length - 1 && (
            <button onClick={() => setI(i + 1)} className="btn-primary rise mt-3">
              Next pair
            </button>
          )}
        </motion.div>
      </AnimatePresence>
      <p className="mt-2 text-[11.5px] text-muted">Approximate values from USDA FoodData Central.</p>
    </div>
  );
}

/* ═══════════════════ Generic two-bin sort (fats) ═══════════════════ */

type SortCard = { id: string; label: string; img?: string; icon?: string; bin: 0 | 1; line: string };

export function BinSort({
  id,
  kc,
  cards,
  bins,
  onDone,
  checkLabel = "Check my sort",
}: {
  id: string;
  kc: string;
  cards: SortCard[];
  bins: [{ title: string; sub: string; tint: string }, { title: string; sub: string; tint: string }];
  onDone?: () => void;
  checkLabel?: string;
}) {
  const [placed, setPlaced] = useState<Record<string, 0 | 1>>({});
  const [sel, setSel] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const refs = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const all = cards.every((c) => placed[c.id] !== undefined);
  const score = cards.filter((c) => placed[c.id] === c.bin).length;
  useGate(checked, onDone);

  function put(cid: string, b: 0 | 1) {
    if (checked) return;
    setPlaced((p) => ({ ...p, [cid]: b }));
    setSel(null);
    track({ phase: "learn", screen: id, event_type: "click", item_id: `${id}-${cid}`, kc, response: b });
  }
  function hit(x: number, y: number): 0 | 1 | null {
    for (const b of [0, 1] as const) {
      const r = refs[b].current?.getBoundingClientRect();
      if (r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return b;
    }
    return null;
  }
  const pool = cards.filter((c) => placed[c.id] === undefined);

  return (
    <div className="w-full">
      <p className="mb-2 text-[14px] text-muted">Drag each food into a bowl, or tap a food then tap a bowl.</p>
      <div className="flex min-h-[86px] flex-wrap justify-center gap-2 rounded-[18px] border border-dashed border-line p-2">
        {pool.length === 0 && <span className="self-center text-[13px] text-muted">All sorted.</span>}
        {pool.map((c) => (
          <motion.button
            key={c.id}
            layoutId={`${id}-${c.id}`}
            drag={!checked}
            dragSnapToOrigin
            whileDrag={{ scale: 1.1, zIndex: 20 }}
            whileHover={{ y: -3 }}
            onDragEnd={(_, info) => {
              const b = hit(info.point.x - window.scrollX, info.point.y - window.scrollY);
              if (b !== null) put(c.id, b);
            }}
            onClick={() => setSel(sel === c.id ? null : c.id)}
            className={`flex w-[78px] cursor-grab touch-none flex-col items-center rounded-2xl bg-tray p-1.5 text-[11.5px] font-semibold leading-tight shadow-[0_3px_10px_-6px_rgba(17,0,0,.4)] active:cursor-grabbing ${sel === c.id ? "ring-4 ring-ink/25" : ""}`}
          >
            <Food img={c.img} icon={c.icon} className="h-11 w-11" />
            <span className="mt-0.5 text-center">{c.label}</span>
          </motion.button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {bins.map((b, k) => {
          const inside = cards.filter((c) => placed[c.id] === k);
          return (
            <div
              key={b.title}
              ref={refs[k]}
              onClick={() => sel && put(sel, k as 0 | 1)}
              className={`min-h-[150px] rounded-[26px] border-2 p-3 transition-colors ${sel ? "cursor-pointer border-ink" : "border-line"}`}
              style={{ background: b.tint }}
            >
              <p className="text-[14.5px] font-semibold">{b.title}</p>
              <p className="text-[12px] text-muted">{b.sub}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {inside.map((c) => {
                  const ok = c.bin === k;
                  return (
                    <motion.button
                      key={c.id}
                      layoutId={`${id}-${c.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!checked)
                          setPlaced((p) => {
                            const n = { ...p };
                            delete n[c.id];
                            return n;
                          });
                      }}
                      className={`flex items-center gap-1 rounded-full bg-tray py-0.5 pl-0.5 pr-2.5 text-[12px] font-semibold ${checked ? (ok ? "ring-2 ring-ok" : "shake ring-2 ring-wrong") : ""}`}
                    >
                      <Food img={c.img} icon={c.icon} className="h-7 w-7" />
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
          className="btn-primary mt-3"
          onClick={() => {
            setChecked(true);
            for (const c of cards) track({ phase: "learn", screen: id, event_type: "answer", item_id: `${id}-${c.id}`, kc, response: placed[c.id], correct: placed[c.id] === c.bin, meta: { final: true } });
            coachSay(score === cards.length ? { text: "All right. Nicely sorted.", mood: "wow" } : { text: `${score} of ${cards.length}. Check the ones marked with a cross.`, mood: "think" });
          }}
        >
          {checkLabel}
        </button>
      ) : (
        <div className="rise mt-3 grid gap-1.5">
          <p className="text-[14.5px] font-semibold">
            {score} of {cards.length} sorted right.
          </p>
          {cards.map((c, i) => (
            <motion.p key={c.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="rounded-xl bg-cream-2 px-3 py-2 text-[13.5px] leading-snug">
              <strong>{c.label}.</strong> {c.line}
            </motion.p>
          ))}
        </div>
      )}
    </div>
  );
}

export function FatSort({ onDone }: { onDone?: () => void }) {
  return (
    <BinSort
      id="fat-sort"
      kc="fat_types"
      onDone={onDone}
      bins={[
        { title: "Mostly unsaturated", sub: "liquid at room temperature; the kind to choose more often", tint: "color-mix(in srgb, var(--fiber) 10%, white)" },
        { title: "Mostly saturated", sub: "solid at room temperature; the kind to keep smaller", tint: "color-mix(in srgb, var(--fat) 12%, white)" },
      ]}
      cards={[
        { id: "olive", label: "Olive oil", img: "/food/olive-oil.webp", bin: 0, line: "Liquid at room temperature: mostly unsaturated fat." },
        { id: "butter", label: "Butter", img: "/food/butter.webp", bin: 1, line: "Solid at room temperature: mostly saturated fat." },
        { id: "salmon", label: "Salmon", img: "/food/salmon.webp", bin: 0, line: "Brings omega-3 fats, a type of unsaturated fat your body can't make." },
        { id: "walnut", label: "Walnuts", img: "/food/walnuts.webp", bin: 0, line: "Mostly unsaturated, including some plant omega-3." },
        { id: "bacon", label: "Bacon", img: "/food/bacon.webp", bin: 1, line: "Processed meat, high in saturated fat and salt." },
        { id: "avocado", label: "Avocado", img: "/food/avocado.webp", bin: 0, line: "Mostly unsaturated fat, plus fiber." },
        { id: "cheese", label: "Cheese", img: "/food/cheese-stick.webp", bin: 1, line: "Brings protein and calcium, but its fat is mostly saturated." },
      ]}
    />
  );
}

/* ═══════════════════ 5.1 A day in Jamie's life (simulator) ═══════════════════ */

type Size = "S" | "M" | "L";
type MealPt = { id: string; t: number; size: Size };
const START = 7;
const END = 24;
const SPAN = END - START;
const AMP: Record<Size, number> = { S: 0.5, M: 0.75, L: 0.95 };
const DUR: Record<Size, number> = { S: 3.5, M: 4.5, L: 5.5 };
const LOW = 0.3;
const BLOCKS = [
  { from: 9, to: 12, label: "Class", kind: "class" },
  { from: 13, to: 16, label: "Class", kind: "class" },
  { from: 17, to: 19, label: "Practice", kind: "practice" },
  { from: 23, to: 24, label: "Sleep", kind: "sleep" },
] as const;
const SIZE_NAME: Record<Size, string> = { S: "Snack", M: "Meal", L: "Big meal" };
const SIZE_FOOD: Record<Size, string> = { S: "/food/banana.webp", M: "/food/meal.webp", L: "/food/pasta.webp" };

function bump(dt: number, s: Size) {
  if (dt <= 0) return 0;
  const a = AMP[s];
  const d = DUR[s];
  const plateau = d * 0.55;
  if (dt < 0.75) return (a * dt) / 0.75;
  if (dt < plateau) return a;
  if (dt < d) return a * (1 - (dt - plateau) / (d - plateau));
  return 0;
}
function energyAt(t: number, meals: MealPt[]) {
  let e = 0.15;
  for (const m of meals) e += bump(t - m.t, m.size);
  return Math.min(1, e);
}
const fmt = (t: number) => {
  const h = Math.floor(t);
  const m = Math.round((t - h) * 60);
  const hh = ((h + 11) % 12) + 1;
  return `${hh}:${m.toString().padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};

type Warn = { id: string; text: string; at: number };

function warnings(meals: MealPt[]): Warn[] {
  const w: Warn[] = [];
  const sorted = [...meals].sort((a, b) => a.t - b.t);
  const low = (from: number, to: number) => {
    for (let t = from; t < to; t += 0.25) if (energyAt(t, meals) < LOW) return t;
    return null;
  };
  const am = low(9, 12);
  if (am !== null) w.push({ id: "am", text: `Running low in morning class (from about ${fmt(am)}).`, at: am });
  const pm = low(13, 16);
  if (pm !== null) w.push({ id: "pm", text: `Running low in afternoon class (from about ${fmt(pm)}).`, at: pm });
  const pr = low(17, 19);
  if (pr !== null) w.push({ id: "practice", text: `Running out of fuel at practice (from about ${fmt(pr)}).`, at: pr });
  for (const m of sorted) {
    const blk = BLOCKS.find((b) => m.t >= b.from && m.t < b.to);
    if (blk) w.push({ id: `during-${m.id}`, text: `Jamie can't eat at ${fmt(m.t)} — that's during ${blk.label.toLowerCase()}.`, at: m.t });
    else if (m.size !== "S" && m.t >= 16 && m.t < 17) w.push({ id: `heavy-${m.id}`, text: `A ${SIZE_NAME[m.size].toLowerCase()} at ${fmt(m.t)} will still be sitting heavy at 5 pm practice.`, at: m.t });
    if (m.size === "L" && m.t >= 21) w.push({ id: `late-${m.id}`, text: `A big meal at ${fmt(m.t)} is close to bedtime at 11.`, at: m.t });
  }
  for (let i = 1; i < sorted.length; i++) {
    const gap = sorted[i].t - sorted[i - 1].t;
    if (gap > 6) w.push({ id: `gap-${i}`, text: `${Math.round(gap)} hours with nothing to eat (${fmt(sorted[i - 1].t)} to ${fmt(sorted[i].t)}).`, at: sorted[i - 1].t + gap / 2 });
  }
  return w;
}

const ART_J = { focused: "/art/jamie-focused.webp", tired: "/art/jamie-tired.webp", run: "/art/jamie-run.webp", exhausted: "/art/jamie-exhausted.webp", sleep: "/art/jamie-sleep.webp", full: "/art/jamie-full.webp" };

export const SIM_SLOTS = [
  { key: "b", label: "Before class", times: [8] },
  { key: "l", label: "Lunch break", times: [12.5] },
  { key: "s", label: "Before practice", times: [16.5] },
  { key: "d", label: "After practice", times: [19.5, 21.5] },
] as const;
const SIZE_LABEL: { id: Size | null; t: string }[] = [
  { id: null, t: "Nothing" },
  { id: "S", t: "Snack" },
  { id: "M", t: "Meal" },
  { id: "L", t: "Big meal" },
];

/** Jamie's day: four times Jamie can eat. Pick how much for each, and watch energy and Jamie change. */
export function DaySimulator({ onDone }: { onDone?: () => void }) {
  const reduce = useReducedMotion();
  const [slots, setSlots] = useState<Record<string, { size: Size | null; t: number }>>({
    b: { size: null, t: 8 },
    l: { size: "M", t: 12.5 },
    s: { size: null, t: 16.5 },
    d: { size: "L", t: 21.5 },
  });
  const [edits, setEdits] = useState(0);
  const meals: MealPt[] = useMemo(() => Object.entries(slots).filter(([, v]) => v.size).map(([k, v]) => ({ id: k, t: v.t, size: v.size as Size })), [slots]);
  const ws = useMemo(() => warnings(meals), [meals]);
  const solved = ws.length === 0;
  useGate(solved || edits >= 6, onDone);
  const prevCount = useRef(ws.length);
  const seen = useRef(new Set(ws.map((w) => w.id)));
  ws.forEach((w) => seen.current.add(w.id));

  useEffect(() => {
    if (ws.length < prevCount.current && ws.length > 0) coachSay({ id: `sim-${ws.length}`, text: `One fewer warning. ${["", "One", "Two", "Three", "Four", "Five", "Six"][ws.length] ?? ws.length} to go.`, mood: "happy", gesture: "nod" });
    if (solved && prevCount.current > 0 && edits > 0) coachSay({ id: "sim-clear", text: "No warnings. Jamie has fuel for class and practice.", mood: "wow", gesture: "cheer" });
    prevCount.current = ws.length;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ws.length]);

  const set = (k: string, v: Partial<{ size: Size | null; t: number }>) => {
    setSlots((x) => ({ ...x, [k]: { ...x[k], ...v } }));
    setEdits((e) => e + 1);
    track({ phase: "learn", screen: "day-sim", event_type: "click", item_id: `sim-${k}`, kc: "needs_timing", meta: { ...v, warnings: ws.length } });
  };

  const X = (t: number) => ((t - START) / SPAN) * 100;
  const path = useMemo(() => {
    let d = "";
    for (let t = START; t <= END; t += 0.25) {
      const x = ((t - START) / SPAN) * 600;
      const y = 120 - energyAt(t, meals) * 100;
      d += `${d ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)} `;
    }
    return d;
  }, [meals]);
  const has = (id: string) => ws.some((w) => w.id === id || w.id.startsWith(id));
  const moments = [
    { id: "am", at: 10.5, label: "Morning class", ok: !has("am"), good: ART_J.focused, bad: ART_J.tired },
    { id: "pm", at: 14.5, label: "Afternoon class", ok: !has("pm") && !has("heavy"), good: ART_J.focused, bad: ART_J.tired },
    { id: "practice", at: 18, label: "Practice", ok: !has("practice"), good: ART_J.run, bad: ART_J.exhausted },
    { id: "late", at: 23.4, label: "Bedtime", ok: !has("late") && !has("gap"), good: ART_J.sleep, bad: ART_J.full },
  ];

  return (
    <div className="w-full">
      <p className="text-[14.5px] leading-snug text-muted">
        Jamie can eat at four times in the day. <strong className="text-ink">Choose how much for each one</strong> and watch the energy line and Jamie change.
      </p>

      <div className="mt-3 rounded-[24px] bg-cream-2 p-3 sm:p-4">
        {/* Jamie at four moments */}
        <div className="relative h-[66px]">
          {moments.map((m) => (
            <div key={m.id} className="absolute bottom-0 flex -translate-x-1/2 flex-col items-center" style={{ left: `${Math.min(96, X(m.at))}%` }}>
              <AnimatePresence mode="wait">
                <motion.img key={m.ok ? "ok" : "no"} src={m.ok ? m.good : m.bad} alt={`${m.label}: ${m.ok ? "doing well" : "struggling"}`} className="illus h-[54px] w-auto object-contain" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.35 }} />
              </AnimatePresence>
              <span className={`absolute -right-2 top-0 grid h-4 w-4 place-items-center rounded-full text-[9px] font-bold text-white ${m.ok ? "bg-ok" : "bg-wrong"}`}>{m.ok ? "✓" : "!"}</span>
            </div>
          ))}
        </div>
        {/* energy curve */}
        <svg viewBox="0 0 600 125" preserveAspectRatio="none" className="h-[96px] w-full sm:h-[118px]" aria-label="Jamie's energy across the day">
          {BLOCKS.map((b) => (
            <rect key={b.from} x={(X(b.from) / 100) * 600} width={((b.to - b.from) / SPAN) * 600} y={0} height={122} fill={b.kind === "practice" ? "rgba(213,0,0,.08)" : b.kind === "sleep" ? "rgba(17,0,0,.14)" : "rgba(17,0,0,.05)"} />
          ))}
          <line x1="0" x2="600" y1={120 - LOW * 100} y2={120 - LOW * 100} stroke="var(--red)" strokeDasharray="4 5" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
          <motion.path d={path + `L600,122 L0,122 Z`} fill="color-mix(in srgb, var(--carb) 20%, transparent)" animate={{ d: path + `L600,122 L0,122 Z` }} transition={{ duration: reduce ? 0 : 0.5, ease: [0.3, 0.7, 0.2, 1] }} />
          <motion.path d={path} fill="none" stroke="var(--carb)" strokeWidth="2.6" vectorEffect="non-scaling-stroke" animate={{ d: path }} transition={{ duration: reduce ? 0 : 0.5, ease: [0.3, 0.7, 0.2, 1] }} />
          {meals.map((m) => (
            <circle key={m.id} cx={(X(m.t) / 100) * 600} cy={120} r={4} fill="var(--ink)" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        <div className="relative mt-1 h-6">
          {BLOCKS.map((b) => (
            <span key={b.from} className={`absolute grid h-6 place-items-center overflow-hidden rounded-lg text-[10.5px] font-semibold ${b.kind === "practice" ? "bg-red/15 text-red-2" : b.kind === "sleep" ? "bg-night text-white" : "bg-ink/[.07] text-ink/70"}`} style={{ left: `${X(b.from)}%`, width: `${((b.to - b.from) / SPAN) * 100}%` }}>
              {b.kind === "sleep" ? "Zz" : b.label}
            </span>
          ))}
        </div>
        <div className="relative mt-1 h-4 text-[10.5px] tabular-nums text-muted">
          {[7, 9, 11, 13, 15, 17, 19, 21, 23].map((h) => (
            <span key={h} className="absolute -translate-x-1/2" style={{ left: `${X(h)}%` }}>
              {((h + 11) % 12) + 1}
              {h === 7 ? "am" : h === 13 ? "pm" : ""}
            </span>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[10.5px] text-muted">
          <span>energy available</span>
          <span className="text-red-2">- - running low</span>
        </div>
      </div>

      {/* the four times Jamie can eat */}
      <div className="mt-3 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {SIM_SLOTS.map((sl) => {
          const v = slots[sl.key];
          return (
            <div key={sl.key} className={`rounded-[22px] border-2 bg-tray p-3 transition-colors duration-300 ${v.size ? "border-transparent" : "border-dashed border-line"}`}>
              <div className="flex items-baseline justify-between gap-1">
                <p className="text-[13.5px] font-semibold leading-tight">{sl.label}</p>
                {sl.times.length === 1 && <span className="text-[12px] tabular-nums text-muted">{fmt(sl.times[0])}</span>}
              </div>
              {sl.times.length > 1 && (
                <div className="mt-1.5 flex gap-1" role="radiogroup" aria-label={`${sl.label} time`}>
                  {sl.times.map((t) => (
                    <button key={t} type="button" role="radio" aria-checked={v.t === t} onClick={() => set(sl.key, { t })} className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold tabular-nums transition-colors ${v.t === t ? "bg-ink text-white" : "bg-cream-2 text-ink/70 hover:text-ink"}`}>
                      {fmt(t)}
                    </button>
                  ))}
                </div>
              )}
              <div className="mt-2 grid h-[64px] place-items-center">
                <AnimatePresence mode="wait">
                  {v.size ? (
                    <motion.img key={v.size} src={SIZE_FOOD[v.size]} alt={SIZE_NAME[v.size]} className="illus object-contain" style={{ height: v.size === "S" ? 44 : v.size === "M" ? 56 : 64 }} initial={{ opacity: 0, scale: 0.85, y: -8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.85 }} transition={{ duration: 0.3 }} />
                  ) : (
                    <motion.span key="none" className="text-[12.5px] text-muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                      Nothing here yet
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1" role="radiogroup" aria-label={`${sl.label}: how much`}>
                {SIZE_LABEL.map((o) => (
                  <button key={o.t} type="button" role="radio" aria-checked={v.size === o.id} onClick={() => set(sl.key, { size: o.id })} className={`rounded-xl px-1.5 py-1.5 text-[12.5px] font-semibold transition-colors duration-200 ${v.size === o.id ? "bg-ink text-white" : "bg-cream-2 text-ink/75 hover:bg-line hover:text-ink"}`}>
                    {o.t}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* what's going wrong, and what's fixed */}
      <ul className="mt-3 grid gap-1.5" aria-live="polite">
        <AnimatePresence initial={false}>
          {ws.map((w) => (
            <motion.li key={w.id} layout initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20, transition: { duration: 0.3 } }} className="flex items-start gap-2.5 rounded-xl bg-wrong-tint px-3 py-2 text-[14px] leading-snug">
              <span className="mt-[6px] h-2 w-2 shrink-0 rounded-full bg-wrong" />
              {w.text}
            </motion.li>
          ))}
        </AnimatePresence>
        {solved && (
          <motion.li initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2.5 rounded-xl bg-ok-tint px-3 py-2 text-[14px] font-semibold">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-ok text-[11px] text-white">✓</span>
            No warnings. Jamie has fuel for class and practice, and sleeps well.
          </motion.li>
        )}
      </ul>
      {!solved && edits >= 4 && (
        <p className="mt-2 rounded-xl bg-cream-2 px-3 py-2 text-[13.5px] leading-snug">
          One way that works: a meal before class, a meal at lunch, a snack before practice, and a normal-size dinner at 7:30.
        </p>
      )}
      <p className="mt-2 text-[11.5px] text-muted">A simplified model to show patterns, not a real measurement of anyone&rsquo;s energy.</p>
    </div>
  );
}


/* ═══════════════════ 5.2 Claim check ═══════════════════ */

const CLAIMS = [
  {
    id: "creatine",
    claim: "“Beef has creatine, and creatine helps with short, hard exercise.”",
    verdict: "partly" as const,
    why: "Partly true. Your body makes creatine and meat and fish bring some. Studies show creatine supplements help with short, high-intensity efforts like sprints and lifting. But a serving of beef has much less than a supplement dose, and supplements aren't for everyone — ask a doctor or Registered Dietitian first.",
    src: "creatine" as const,
  },
  {
    id: "powder",
    claim: "“You need protein powder to build muscle.”",
    verdict: "false" as const,
    why: "False. Powder is just another protein source. Most students can get enough from food spread across the day — eggs, yogurt, beans, chicken, tofu.",
    src: "exercise" as const,
  },
  {
    id: "multi",
    claim: "“A multivitamin means I don't need to eat vegetables.”",
    verdict: "false" as const,
    why: "False. A pill doesn't bring fiber, and vegetables carry many helpful compounds a pill doesn't copy. A multivitamin can fill specific gaps; it doesn't replace food.",
    src: "vitamins" as const,
  },
  {
    id: "yellow",
    claim: "“Bright yellow urine after a B-vitamin pill means it's really working.”",
    verdict: "false" as const,
    why: "False. That's extra vitamin B2 leaving your body — the water-soluble vitamins you don't use get flushed out. Remember big idea 3.",
    src: "vitamins" as const,
  },
];
const VERDICTS = [
  { id: "true", label: "True" },
  { id: "partly", label: "Partly true" },
  { id: "false", label: "False" },
] as const;

export function ClaimCards({ onDone }: { onDone?: () => void }) {
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<Record<string, string>>({});
  const c = CLAIMS[i];
  const a = ans[c.id];
  useGate(Object.keys(ans).length >= CLAIMS.length, onDone);

  return (
    <div className="w-full">
      <div className="relative h-[300px] sm:h-[280px]">
        {/* stacked deck behind */}
        {CLAIMS.slice(i + 1, i + 3).map((x, k) => (
          <div key={x.id} className="absolute inset-x-0 top-0 h-full rounded-[26px] border border-line bg-tray" style={{ transform: `translateY(${(k + 1) * 8}px) scale(${1 - (k + 1) * 0.04})`, zIndex: 1 - k, opacity: 0.8 - k * 0.3 }} aria-hidden />
        ))}
        <AnimatePresence mode="popLayout">
          <motion.div
            key={c.id}
            initial={{ y: 30, opacity: 0, rotate: 2 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            exit={{ x: a === "false" ? -320 : 320, rotate: a === "false" ? -12 : 12, opacity: 0, transition: { duration: 0.35 } }}
            className="absolute inset-0 z-10 flex flex-col rounded-[26px] border border-ink/15 bg-tray p-5 shadow-[0_18px_40px_-24px_rgba(17,0,0,.55)]"
          >
            <p className="text-[12.5px] font-semibold text-muted">
              Heard on campus · {i + 1} of {CLAIMS.length}
            </p>
            <p className="font-display mt-2 text-[21px] font-bold leading-tight sm:text-[23px]">{c.claim}</p>
            <div className="mt-auto">
              {!a ? (
                <div className="grid grid-cols-3 gap-2">
                  {VERDICTS.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => {
                        setAns((s) => ({ ...s, [c.id]: v.id }));
                        track({ phase: "learn", screen: "claims", event_type: "answer", item_id: `claim-${c.id}`, kc: "claim_check", response: v.id, correct: v.id === c.verdict });
                      }}
                      className="rounded-2xl border border-line bg-cream-2 px-2 py-2.5 text-[14px] font-semibold transition-[border-color,transform] hover:border-ink active:scale-95"
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              ) : (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                  <p className={`text-[14px] leading-snug ${a === c.verdict ? "" : ""}`}>
                    <span className={`mr-1 inline-block rounded-full px-2 py-0.5 text-[12px] font-bold ${a === c.verdict ? "bg-ok-tint text-ok" : "bg-wrong-tint text-wrong"}`}>{a === c.verdict ? "✓ You got it" : `You said ${VERDICTS.find((v) => v.id === a)!.label.toLowerCase()}`}</span>
                    {c.why}
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <a href={SRC2[c.src].href} target="_blank" rel="noreferrer" className="text-[11.5px] text-muted underline underline-offset-2">
                      {SRC2[c.src].who}
                    </a>
                    {i < CLAIMS.length - 1 && (
                      <button onClick={() => setI(i + 1)} className="btn-primary !px-4 !py-2 !text-[14px]">
                        Next claim
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ═══════════════════ Wrap-up: five big ideas ═══════════════════ */

export const BIG_IDEAS = [
  { n: 1, t: "What's in your food", a: "Most foods play several roles. Fat has 9 kcal per gram; carbohydrate and protein have 4. Small nutrients do big jobs.", img: "/food/milk.webp" },
  { n: 2, t: "What makes a meal last", a: "Keep the carbohydrate, slow it down: whole not juiced, whole grain, and a protein, fat or fiber partner.", img: "/food/oatmeal.webp" },
  { n: 3, t: "What your body needs", a: "Protein and vitamin C aren't saved for later, so spread them out. A practice day needs more fuel.", img: "/food/egg.webp" },
  { n: 4, t: "How much is on the plate", a: "Same calories, different nutrients. Size it with your hand; watch oil, sauces and sweet drinks.", img: "/food/olive-oil.webp" },
  { n: 5, t: "Real life", a: "What helps depends on when you last ate and what's next. Water around practice; supplements don't replace food. Check claims with the ideas above.", img: "/food/banana.webp" },
];

export function Takeaways() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="grid w-full gap-2">
      {BIG_IDEAS.map((b, i) => (
        <motion.button
          key={b.n}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 * i }}
          onClick={() => setOpen(open === b.n ? null : b.n)}
          className="flex items-start gap-3 rounded-[20px] bg-cream-2 p-3.5 text-left transition-[background-color] hover:bg-line"
          aria-expanded={open === b.n}
        >
          <img src={b.img} alt="" className="illus h-11 w-11 shrink-0 object-contain" />
          <span className="flex-1">
            <span className="block text-[15.5px] font-semibold">
              {b.n}. {b.t}
            </span>
            <AnimatePresence initial={false}>
              {(open === b.n || open === null) && (
                <motion.span initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="block overflow-hidden text-[14px] leading-snug text-muted">
                  {b.a}
                </motion.span>
              )}
            </AnimatePresence>
          </span>
        </motion.button>
      ))}
    </div>
  );
}

/* ═══════════════════ Optional nutrient guide ═══════════════════ */

type Dex = { id: string; name: string; group: string; color: string; what: string; where: string; part: number; foods: string[]; keep?: string; partner?: string };
const FD = (...ids: string[]) => ids.map((x) => `/food/${x}.webp`);
export const NUTRIENTS: Dex[] = [
  { id: "carb", name: "Carbohydrate", group: "The big three + fiber", color: "#b86e00", part: 0, foods: FD("rice", "oatmeal", "banana"), keep: "Small store (glycogen)", what: "Fastest fuel for brain and muscles. 4 kcal per gram.", where: "Rice, pasta, bread, oats, potatoes, fruit, beans" },
  { id: "protein", name: "Protein", group: "The big three + fiber", color: "#8f1d3a", part: 0, foods: FD("chicken", "egg", "tofu"), keep: "No spare tank", what: "Builds and repairs muscle; digests slowly, so meals last. 4 kcal per gram.", where: "Eggs, yogurt, chicken, fish, tofu, beans, lentils" },
  { id: "fat", name: "Fat", group: "The big three + fiber", color: "#8a6d1d", part: 0, foods: FD("olive-oil", "avocado", "almonds"), keep: "Large store", what: "Concentrated energy (9 kcal per gram); carries vitamins A, D, E, K.", where: "Oils, nuts, seeds, avocado, fish, dairy" },
  { id: "fiber", name: "Fiber", group: "The big three + fiber", color: "#4f7a2b", part: 0, foods: FD("broccoli", "black-beans", "raspberries"), what: "Slows sugar into the blood and feeds your gut bacteria.", where: "Vegetables, fruit, beans, whole grains" },
  { id: "unsat", name: "Unsaturated fat", group: "The big three + fiber", color: "#4f7a2b", part: 0, foods: FD("olive-oil", "walnuts", "avocado"), what: "Liquid at room temperature; the type to choose more often.", where: "Olive oil, nuts, avocado, fish" },
  { id: "omega3", name: "Omega-3", group: "The big three + fiber", color: "#4a6fa5", part: 0, foods: FD("salmon", "walnuts"), what: "An unsaturated fat your body can't make on its own.", where: "Salmon, sardines, walnuts, flax, chia" },
  { id: "b2", name: "Vitamin B2", group: "Water-soluble vitamins", color: "#c99a00", part: 0, foods: FD("milk", "yogurt", "egg"), keep: "Not stored", what: "Helps turn food into energy. Extra leaves in urine — that's the bright yellow.", where: "Milk, yogurt, eggs, fortified cereal" },
  { id: "b12", name: "Vitamin B12", group: "Water-soluble vitamins", color: "#8f1d3a", part: 0, foods: FD("egg", "salmon", "milk"), keep: "Stored for years", what: "Needed for blood and nerves. Found naturally only in animal foods.", where: "Meat, fish, eggs, dairy; fortified plant milk for vegans" },
  { id: "folate", name: "Folate", group: "Water-soluble vitamins", color: "#4f7a2b", part: 0, foods: FD("spinach", "lentils", "black-beans"), keep: "Not stored much", what: "Helps make new cells.", where: "Leafy greens, beans, lentils, fortified bread" },
  { id: "c", name: "Vitamin C", group: "Water-soluble vitamins", color: "#e07a14", part: 0, foods: FD("orange", "bell-pepper", "raspberries"), keep: "Not stored", partner: "Helps you absorb plant iron", what: "Helps heal tissue and protects cells.", where: "Bell peppers, citrus, berries, broccoli, tomatoes" },
  { id: "a", name: "Vitamin A", group: "Fat-soluble vitamins", color: "#b4430f", part: 0, foods: FD("carrot", "sweet-potato", "spinach"), keep: "Stored in the liver", partner: "Absorbed better with a little fat", what: "Vision and immune function.", where: "Carrots, sweet potato, spinach, eggs" },
  { id: "d", name: "Vitamin D", group: "Fat-soluble vitamins", color: "#d9a400", part: 0, foods: FD("salmon", "egg", "milk"), keep: "Stored", partner: "Helps you absorb calcium", what: "Made in skin from sunlight — too weak in winter this far north.", where: "Salmon, egg yolk, fortified milk" },
  { id: "e", name: "Vitamin E", group: "Fat-soluble vitamins", color: "#8a6d1d", part: 0, foods: FD("almonds", "pumpkin-seeds", "olive-oil"), keep: "Stored", what: "Protects cells from damage.", where: "Nuts, seeds, vegetable oils" },
  { id: "k", name: "Vitamin K", group: "Fat-soluble vitamins", color: "#2f6b3a", part: 0, foods: FD("spinach", "broccoli"), keep: "Stored", what: "Helps blood clot.", where: "Leafy greens, broccoli" },
  { id: "iron", name: "Iron", group: "Minerals", color: "#8f1d3a", part: 0, foods: FD("steak", "lentils", "tofu"), partner: "Vitamin C helps; tea at the meal blocks", what: "Carries oxygen in your blood. Low iron can leave you tired.", where: "Meat, fish; beans, lentils, tofu, fortified cereal" },
  { id: "calcium", name: "Calcium", group: "Minerals", color: "#4a6fa5", part: 0, foods: FD("milk", "soy-milk", "yogurt"), partner: "Vitamin D helps you absorb it", what: "Bones, teeth and every muscle movement.", where: "Dairy, fortified plant milk, calcium-set tofu" },
  { id: "zinc", name: "Zinc", group: "Minerals", color: "#6f6060", part: 0, foods: FD("steak", "pumpkin-seeds", "chickpeas"), what: "Immune function and healing. Absorbs better from animal foods.", where: "Meat, shellfish, beans, seeds, nuts" },
  { id: "mg", name: "Magnesium", group: "Minerals", color: "#4f7a2b", part: 0, foods: FD("almonds", "spinach", "black-beans"), what: "Muscle and nerve function, energy use.", where: "Nuts, seeds, beans, whole grains, leafy greens" },
  { id: "potassium", name: "Potassium", group: "Minerals", color: "#b86e00", part: 0, foods: FD("banana", "potato", "yogurt"), what: "Fluid balance and muscle contractions.", where: "Bananas, potatoes, beans, yogurt" },
  { id: "na", name: "Sodium", group: "Minerals", color: "#6f6060", part: 0, foods: FD("chips", "ramen", "pretzels"), what: "Needed in small amounts; most people get too much from packaged food.", where: "Salt, chips, instant noodles, processed meat" },
  { id: "creatine", name: "Creatine", group: "Other things you'll hear about", color: "#8f1d3a", part: 0, foods: FD("steak", "salmon"), what: "Energy for short, hard efforts. Your body makes it; some comes from meat and fish.", where: "Beef, fish (supplements: ask a doctor or RD)" },
  { id: "caffeine", name: "Caffeine", group: "Other things you'll hear about", color: "#6b2f1a", part: 0, foods: FD("coffee", "tea", "energy-drink"), what: "A stimulant, not a nutrient. It doesn't fill an eating gap.", where: "Coffee, tea, energy drinks, soda" },
];

export function NutrientGuide({ unlockedPart, onClose }: { unlockedPart: number; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const groups = Array.from(new Set(NUTRIENTS.map((n) => n.group)));
  const unlocked = NUTRIENTS.filter((n) => n.part <= unlockedPart).length;
  const cur = NUTRIENTS.find((n) => n.id === open);
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && (open ? setOpen(null) : onClose());
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose, open]);

  return (
    <motion.div className="fixed inset-0 z-[60] flex justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <button className="absolute inset-0 bg-night/35 backdrop-blur-[3px]" onClick={onClose} aria-label="Close nutrient guide" />
      <motion.aside
        role="dialog"
        aria-label="Nutrient guide"
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 260, damping: 30 }}
        className="relative flex h-full w-full max-w-[520px] flex-col overflow-hidden bg-porcelain shadow-2xl"
      >
        {/* header: a little still life */}
        <div className="relative overflow-hidden bg-night px-6 pb-5 pt-6 text-[#f8f1e4]">
          <div className="pointer-events-none absolute -right-6 -top-4 flex -space-x-6 opacity-90" aria-hidden>
            {FD("orange", "salmon", "broccoli").map((f, i) => (
              <motion.img key={f} src={f} alt="" className="illus h-24 w-24 object-contain" initial={{ y: -40, opacity: 0, rotate: -20 }} animate={{ y: 0, opacity: 1, rotate: i * 8 - 8 }} transition={{ delay: 0.15 + i * 0.1, type: "spring", stiffness: 200, damping: 14 }} />
            ))}
          </div>
          <div className="relative flex items-start justify-between gap-2">
            <div>
              <p className="font-display text-[32px] font-extrabold leading-none">Nutrient guide</p>
              <p className="mt-2 text-[13px] text-[#f8f1e4]/70">Optional. {unlocked} of {NUTRIENTS.length} unlocked — more open as you go.</p>
            </div>
          </div>
          <div className="relative mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
            <motion.div className="h-full rounded-full bg-red" initial={{ width: 0 }} animate={{ width: `${(unlocked / NUTRIENTS.length) * 100}%` }} transition={{ delay: 0.3, duration: 0.8 }} />
          </div>
          <div className="relative mt-4 flex gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search, e.g. iron" className="w-full rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[14px] text-white placeholder:text-white/50 outline-none focus:border-white/60" />
            <button onClick={onClose} className="shrink-0 rounded-full bg-[#f8f1e4] px-4 py-2 text-[13px] font-semibold text-ink">
              Close
            </button>
          </div>
        </div>

        <div className="relative flex-1 overflow-y-auto p-5">
          {groups.map((g) => {
            const list = NUTRIENTS.filter((n) => n.group === g && n.name.toLowerCase().includes(q.toLowerCase()));
            if (!list.length) return null;
            return (
              <div key={g} className="mb-6">
                <p className="mb-2.5 font-display text-[17px] font-bold">{g}</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {list.map((n, i) => {
                    const lock = n.part > unlockedPart;
                    return (
                      <motion.button
                        key={n.id}
                        disabled={lock}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.03 * i }}
                        whileHover={lock ? undefined : { y: -3 }}
                        onClick={() => {
                          setOpen(n.id);
                          track({ phase: "learn", screen: "nutrient-guide", event_type: "click", item_id: `dex-${n.id}` });
                        }}
                        className="group relative overflow-hidden rounded-[22px] bg-tray text-left shadow-[0_6px_18px_-14px_rgba(17,0,0,.6)] ring-1 ring-line disabled:cursor-not-allowed"
                      >
                        <div className="relative flex h-[78px] items-end justify-center overflow-hidden" style={{ background: lock ? "#ece7d6" : `color-mix(in srgb, ${n.color} 16%, #fffdf4)` }}>
                          <div className={`flex -space-x-4 pb-1 transition-transform duration-300 group-hover:scale-110 ${lock ? "opacity-30 grayscale" : ""}`}>
                            {n.foods.slice(0, 3).map((f) => (
                              <img key={f} src={f} alt="" className="illus h-14 w-14 object-contain" />
                            ))}
                          </div>
                          {lock && <span className="absolute inset-0 grid place-items-center text-[22px]" aria-hidden>🔒</span>}
                        </div>
                        <div className="px-3 pb-3 pt-2">
                          <p className="flex items-center gap-1.5 text-[14.5px] font-semibold">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ background: lock ? "#cfc6ae" : n.color }} />
                            {lock ? "Locked" : n.name}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-muted">{lock ? `Opens in big idea ${n.part + 1}` : n.what}</p>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <p className="text-[11.5px] leading-snug text-muted">General education, not medical advice. Sources: NIH Office of Dietary Supplements; MedlinePlus.</p>
        </div>

        {/* detail card slides up */}
        <AnimatePresence>
          {cur && (
            <motion.div className="absolute inset-0 z-10 flex flex-col bg-porcelain" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 260, damping: 30 }}>
              <div className="relative flex h-[210px] shrink-0 items-end justify-center overflow-hidden" style={{ background: `color-mix(in srgb, ${cur.color} 22%, #fffdf4)` }}>
                <button onClick={() => setOpen(null)} className="absolute left-4 top-4 rounded-full bg-tray px-3 py-1.5 text-[13px] font-semibold shadow-sm">
                  ← All nutrients
                </button>
                <div className="flex -space-x-6 pb-3">
                  {cur.foods.map((f, i) => (
                    <motion.img key={f} src={f} alt="" className="illus h-32 w-32 object-contain drop-shadow-lg" initial={{ y: 80, opacity: 0, rotate: -15 }} animate={{ y: 0, opacity: 1, rotate: (i - 1) * 7 }} transition={{ delay: 0.1 + i * 0.08, type: "spring", stiffness: 220, damping: 14 }} />
                  ))}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-6">
                <p className="text-[12.5px] font-semibold" style={{ color: cur.color }}>
                  {cur.group}
                </p>
                <p className="font-display text-[34px] font-extrabold leading-none">{cur.name}</p>
                <p className="mt-3 text-[16px] leading-relaxed">{cur.what}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {cur.keep && <span className="rounded-full bg-cream-2 px-3 py-1 text-[12.5px] font-semibold">🫙 {cur.keep}</span>}
                  {cur.partner && <span className="rounded-full bg-ok-tint px-3 py-1 text-[12.5px] font-semibold text-ok">🤝 {cur.partner}</span>}
                </div>
                <p className="mt-5 text-[13px] font-semibold text-muted">Found in</p>
                <p className="mt-1 text-[15px] leading-relaxed">{cur.where}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.aside>
    </motion.div>
  );
}
