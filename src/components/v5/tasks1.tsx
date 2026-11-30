"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Condition } from "@/lib/session";
import type { Macro } from "@/content/kcs";
import { MACRO } from "@/content/kcs";
import { TaskFrame, type TaskApi } from "./TaskFrame";
import { ART, F, FoodCard, Mark, Meter, PlateScene, useDrag } from "./kit5";
import { PackBuckets, PACK_ITEMS } from "../module/v2";

type P = { condition: Condition; onDone: () => void };

/* ═══════════════ T1 · Pack the buckets (from v2) ═══════════════ */

export function PackTask({ condition, onDone }: P) {
  const PACK = PACK_ITEMS();
  return (
    <TaskFrame<Record<string, Macro[]>>
      id="T1-pack"
      kc="multi_roles"
      condition={condition}
      who="The dining-hall pantry"
      scenario={<>Eight foods are waiting to be shelved. Some of them belong on more than one shelf.</>}
      prompt="Drag each food into every bucket it belongs in."
      grade={(a) => {
        const exact = (p: (typeof PACK)[number]) => {
          const m = a[p.f.id] ?? [];
          return m.length === p.roles.length && p.roles.every((r) => m.includes(r));
        };
        const right = PACK.filter(exact).length;
        return {
          correct: right >= 7,
          headline: `${right} of ${PACK.length} foods exactly right`,
          lines: PACK.filter((p) => !exact(p)).map((p) => ({ tone: "wrong" as const, text: `${p.f.name.replace(/, (cooked|shelled|baked)$/, "")}: ${p.why}` })),
        };
      }}
      scaffold="Think: for one food → which roles does it play → is any one role enough to describe it?"
      why="Many foods play more than one role. Quinoa is a grain but also brings protein and fiber; almonds are mostly fat with protein and fiber; avocado is fat and fiber. Asking “which roles does this food play?” instead of “is this a protein?” is what lets you spot what a meal already has and what it's missing."
      points={[
        { id: "multi", text: "Many foods belong in more than one bucket" },
        { id: "example", text: "Names an example (e.g. quinoa = carbohydrate + protein + fiber)" },
        { id: "meal", text: "Knowing all the roles helps you see what a meal is missing" },
      ]}
      onDone={onDone}
    >
      {(api) => <PackBuckets task={api} />}
    </TaskFrame>
  );
}

/* ═══════════════ T2 · Read a label: work out the energy ═══════════════ */

export const LABEL_ROWS = [
  { id: "carb", label: "Total carbohydrate", g: 20, need: 4, color: "var(--carb)" },
  { id: "protein", label: "Protein", g: 10, need: 4, color: "var(--protein)" },
  { id: "fat", label: "Total fat", g: 17, need: 9, color: "var(--fat)" },
] as const;
const TOKENS = [4, 9, 7, 2];

export function EnergyLabelTask({ condition, onDone }: P) {
  return (
    <TaskFrame<Record<string, number>>
      id="T2-label"
      kc="energy_calc"
      condition={condition}
      who="Peanut-butter toast, from its label"
      scenario={<>Each gram of a macronutrient brings a set amount of energy. Give every row its kcal-per-gram tag, and the total adds itself up.</>}
      prompt="Drag the right kcal-per-gram tag onto each row of the label."
      grade={(a) => {
        const wrong = LABEL_ROWS.filter((r) => a[r.id] !== r.need);
        return {
          correct: wrong.length === 0,
          headline: wrong.length === 0 ? "≈ 273 kcal — every row right" : `${3 - wrong.length} of 3 rows right`,
          lines: [
            ...LABEL_ROWS.map((r) => ({
              tone: (a[r.id] === r.need ? "ok" : "wrong") as "ok" | "wrong",
              text: `${r.label}: ${r.g} g × ${r.need} = ${r.g * r.need} kcal${a[r.id] !== r.need ? ` (you used × ${a[r.id]})` : ""}.`,
            })),
            { tone: "info", text: "Fat is only 17 g, but it brings 153 of the 273 kcal — more than half." },
          ],
        };
      }}
      scaffold="Think: which macronutrients give 4 kcal per gram → which gives 9."
      why="Carbohydrate and protein each give about 4 kcal per gram; fat gives about 9. So 20 × 4 + 10 × 4 + 17 × 9 = 80 + 40 + 153 ≈ 273 kcal. The peanut butter's fat is a small number of grams but more than half the energy — that's what “energy-dense” means."
      points={[
        { id: "four", text: "Carbohydrate and protein: about 4 kcal per gram" },
        { id: "nine", text: "Fat: about 9 kcal per gram" },
        { id: "dense", text: "So a few grams of fat can be most of the energy" },
      ]}
      onDone={onDone}
    >
      {(api) => <EnergyLabel api={api} />}
    </TaskFrame>
  );
}

type LabelRow = { id: string; label: string; g: number; need: number; color: string };
export function EnergyLabel({ api, rows = LABEL_ROWS as unknown as LabelRow[], img = F("pb-toast"), caption = "Whole-grain toast + 2 tbsp peanut butter", onTotal }: { api: TaskApi<Record<string, number>>; rows?: LabelRow[]; img?: string; caption?: string; onTotal?: (tags: Record<string, number>) => void }) {
  const LABEL_ROWS = rows;
  const [tags, setTags] = useState<Record<string, number>>({});
  const d = useDrag(api.locked);
  const set = (row: string, v: number) => {
    const n = { ...tags, [row]: v };
    setTags(n);
    onTotal?.(n);
    api.set(n, LABEL_ROWS.every((r) => n[r.id]));
  };
  const total = LABEL_ROWS.reduce((s, r) => s + (tags[r.id] ? r.g * tags[r.id] : 0), 0);
  return (
    <div className="grid items-start gap-6 md:grid-cols-[220px_1fr]">
      <div className="flex flex-col items-center">
        <motion.img src={img} alt="" className="illus h-44 w-44 object-contain" animate={{ y: [0, -4, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }} />
        <p className="mt-1 text-center text-[13px] text-muted">{caption}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2" aria-label="kcal-per-gram tags">
          {TOKENS.map((t) => (
            <button
              key={t}
              {...d.card(`tok-${t}`, "", (z) => set(z, t), `×${t}`)}
              className={`rounded-full border-2 px-4 py-2 font-display text-[18px] font-extrabold transition-[border-color,transform] active:scale-95 ${d.selected === `tok-${t}` ? "border-ink bg-ink text-white" : "border-ink/15 bg-tray hover:border-ink"} ${api.locked ? "opacity-50" : "cursor-grab"}`}
            >
              ×{t}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[12px] text-muted">Drag a tag, or tap a tag then a row</p>
      </div>
      {/* the label */}
      <div className="rounded-[14px] border-[3px] border-ink bg-white p-4 font-sans">
        <p className="font-display text-[26px] font-black leading-none">Nutrition Facts</p>
        <p className="mt-1 border-b-[6px] border-ink pb-1 text-[13px]">1 serving</p>
        {LABEL_ROWS.map((r) => {
          const t = tags[r.id];
          return (
            <div key={r.id} {...d.zone(r.id)} className={`grid grid-cols-[1fr_auto_auto] items-center gap-3 border-b border-ink/30 py-2.5 transition-colors ${d.hot === r.id || (d.selected && !api.locked) ? "bg-cream-2" : ""} ${d.selected ? "cursor-pointer" : ""}`}>
              <span className="text-[15px]">
                <strong>{r.label}</strong> {r.g} g
              </span>
              <span className={`grid h-9 min-w-[56px] place-items-center rounded-full border-2 border-dashed px-2 font-display text-[16px] font-extrabold ${t ? "border-transparent text-white" : "border-ink/30 text-muted"}`} style={t ? { background: r.color } : undefined}>
                {t ? `×${t}` : "?"}
              </span>
              <span className="flex w-20 items-center justify-end gap-1.5 text-right font-display text-[17px] font-bold tabular-nums">
                {t ? `${r.g * t}` : "—"}
                {api.revealed && <Mark ok={t === r.need} />}
              </span>
            </div>
          );
        })}
        <div className="mt-3 flex items-baseline justify-between">
          <span className="text-[15px] font-bold">Energy</span>
          <motion.span key={total} initial={{ scale: 1.3, color: "#c8402a" }} animate={{ scale: 1, color: "#24160f" }} className="font-display text-[34px] font-black tabular-nums">
            {total} kcal
          </motion.span>
        </div>
        {/* where the energy comes from */}
        <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-cream-2">
          {LABEL_ROWS.map((r) => (
            <motion.span key={r.id} style={{ background: r.color }} animate={{ width: total ? `${((tags[r.id] ? r.g * tags[r.id] : 0) / total) * 100}%` : "0%" }} transition={{ type: "spring", stiffness: 120, damping: 18 }} />
          ))}
        </div>
      </div>
      {d.ghostEl}
    </div>
  );
}

/* ═══════════════ T3 · E1 Build your exam breakfast ═══════════════ */

type BItem = { id: string; label: string; img: string; carb: number; fast: number; protein: number; fat: number; fiber: number; line: string };
const BFAST: BItem[] = [
  { id: "bagel", label: "Bagel + jam", img: F("bagel-jam"), carb: 1, fast: 1, protein: 0.2, fat: 0, fiber: 0, line: "Bagel with jam: refined starch plus sugar — fast in, fast out." },
  { id: "oj", label: "Orange juice", img: F("orange-juice"), carb: 0.8, fast: 1, protein: 0, fat: 0, fiber: 0, line: "Orange juice: sugar with the fiber squeezed out, so it hits fast." },
  { id: "smoothie", label: "Fruit smoothie", img: F("smoothie"), carb: 0.9, fast: 0.8, protein: 0.1, fat: 0, fiber: 0.2, line: "Smoothie: blending breaks up the fruit's fiber, so the sugar arrives quickly." },
  { id: "donut", label: "Glazed doughnut", img: F("doughnut"), carb: 1, fast: 1, protein: 0.1, fat: 0.5, fiber: 0, line: "Doughnut: mostly sugar and refined flour: energy that comes fast and fades fast." },
  { id: "oatmeal", label: "Oatmeal", img: F("oatmeal"), carb: 0.9, fast: 0.3, protein: 0.3, fat: 0.1, fiber: 1, line: "Oatmeal: carbohydrate that comes with fiber, so it digests steadily." },
  { id: "milk", label: "Glass of milk", img: F("milk"), carb: 0.4, fast: 0.4, protein: 0.8, fat: 0.4, fiber: 0, line: "Milk: protein plus some carbohydrate — slows the meal down." },
  { id: "pb", label: "Peanut butter", img: F("peanut-butter"), carb: 0.1, fast: 0, protein: 0.6, fat: 1, fiber: 0.3, line: "Peanut butter: fat and some protein — keeps food in your stomach longer." },
  { id: "egg", label: "Two eggs", img: F("egg"), carb: 0, fast: 0, protein: 1, fat: 0.7, fiber: 0, line: "Eggs: protein and fat, no fast sugar — a steadying add-on." },
  { id: "banana", label: "Banana", img: F("banana"), carb: 0.8, fast: 0.6, protein: 0, fat: 0, fiber: 0.4, line: "Banana: carbohydrate with a little fiber; on its own it fades by mid-morning." },
  { id: "coffee", label: "Black coffee", img: F("coffee"), carb: 0, fast: 0, protein: 0, fat: 0, fiber: 0, line: "Coffee: a stimulant, not fuel — it doesn't add energy that lasts." },
];

/** Energy curve 8:00 → 12:00 for a breakfast (illustrative model). */
function breakfastCurve(items: BItem[]) {
  const carb = Math.min(1.6, items.reduce((s, i) => s + i.carb, 0));
  const slow = items.reduce((s, i) => s + i.protein + i.fat * 0.8 + i.fiber * 0.8, 0);
  const fastShare = carb ? items.reduce((s, i) => s + i.carb * i.fast, 0) / carb : 0;
  const pts: number[] = [];
  for (let k = 0; k <= 16; k++) {
    const t = k / 4; // hours after 8
    const peakT = 0.5 + (1 - fastShare) * 0.8 + Math.min(slow, 2) * 0.15;
    const dur = 1.2 + Math.min(slow, 2.4) * 0.9 + (1 - fastShare) * 0.8;
    let v = 0.12;
    if (carb > 0) {
      const rise = Math.min(1, t / peakT);
      const fall = t > peakT ? Math.max(0, 1 - (t - peakT) / dur) : 1;
      const amp = 0.35 + carb * 0.35 + fastShare * 0.2;
      v += amp * rise * fall - (t > peakT + dur * 0.8 ? fastShare * 0.08 : 0);
    } else v += Math.min(0.25, slow * 0.12) * Math.min(1, t / 0.8);
    pts.push(Math.max(0.04, Math.min(1, v)));
  }
  return pts;
}
const goodBreakfast = (ids: string[]) => {
  const it = BFAST.filter((b) => ids.includes(b.id));
  // a real carbohydrate for fuel, a protein / fat / fiber partner to slow it, and not a doughnut
  const hasCarb = it.some((i) => i.carb >= 0.8);
  const steady = it.some((i) => i.protein >= 0.6 || i.fat >= 0.7 || i.fiber >= 1);
  return hasCarb && steady && !ids.includes("donut");
};

export function ExamBreakfastTask({ condition, onDone }: P) {
  return (
    <TaskFrame<string[]>
      id="E1"
      kc="digestion_speed"
      condition={condition}
      portrait={ART.jamie.focused}
      who="Jamie, the morning of a 9 am – 12 pm exam"
      scenario={<>Three hours, no food allowed in the room. Jamie wants energy that lasts until noon, not just until 10.</>}
      prompt="Build Jamie's breakfast: drag up to three things onto the plate."
      grade={(ids) => {
        const ok = goodBreakfast(ids);
        const it = BFAST.filter((b) => ids.includes(b.id));
        return {
          correct: ok,
          headline: ok ? "Jamie stays sharp until noon" : "Jamie starts fading before the exam ends",
          lines: it.map((i) => ({ tone: (i.protein >= 0.6 || i.fat >= 0.7 || i.fiber >= 1 ? "ok" : i.carb > 0 && i.fast < 0.7 ? "info" : "wrong") as "ok" | "info" | "wrong", text: i.line })),
        };
      }}
      hint="Look at the curve before noon. Does the plate have fuel, and something to slow that fuel down?"
      solution={<>A carbohydrate for fuel (oatmeal is the steadiest; a banana works too) <strong>plus</strong> a protein or fat partner (eggs, milk or peanut butter), e.g. oatmeal + milk + a banana, or oatmeal + peanut butter.</>}
      explainPrompt="How does your breakfast keep Jamie going until noon?"
      scaffold="Think: what in your plate is carbohydrate → what comes with it → how fast does it digest."
      why="Every good exam breakfast still has carbohydrate — it's the brain's fuel. What makes it last is what comes with it: protein, fat and fiber keep food in the stomach longer, so the energy reaches the blood slowly. Oatmeal with milk and peanut butter, or eggs with fruit, last until noon; juice, a smoothie or a doughnut on their own bring energy that comes fast and fades by mid-exam."
      points={[
        { id: "carb", text: "Keeps a carbohydrate for fuel" },
        { id: "slow", text: "Adds protein, fat or fiber so it digests slowly" },
        { id: "last", text: "So the energy lasts the full three hours" },
      ]}
      onDone={onDone}
    >
      {(api) => <BreakfastBuilder api={api} />}
    </TaskFrame>
  );
}

function BreakfastBuilder({ api }: { api: TaskApi<string[]> }) {
  const [ids, setIds] = useState<string[]>([]);
  const d = useDrag(api.locked);
  const put = (id: string) => {
    if (ids.includes(id) || ids.length >= 3) return;
    const n = [...ids, id];
    setIds(n);
    api.set(n, n.length > 0);
  };
  const take = (id: string) => {
    if (api.locked) return;
    const n = ids.filter((x) => x !== id);
    setIds(n);
    api.set(n, n.length > 0);
  };
  const items = BFAST.filter((b) => ids.includes(b.id));
  const pts = useMemo(() => breakfastCurve(items), [items]);
  const path = pts.map((v, k) => `${k ? "L" : "M"}${(k / 16) * 300},${120 - v * 105}`).join(" ");
  const endV = pts[14];
  const ok = goodBreakfast(ids);

  return (
    <div>
      <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
        {BFAST.map((b) => (
          <FoodCard key={b.id} img={b.img} label={b.label} used={ids.includes(b.id)} active={d.selected === b.id} disabled={api.locked || ids.includes(b.id)} {...d.card(b.id, b.img, () => put(b.id))} />
        ))}
      </div>
      <div className="mt-5 grid items-center gap-6 md:grid-cols-[1fr_1fr]">
        <div {...d.zone("plate")} className={`relative rounded-[28px] p-3 transition-colors ${d.hot === "plate" || d.selected ? "bg-cream-2 ring-2 ring-dashed ring-ink/30" : ""} ${d.selected ? "cursor-pointer" : ""}`}>
          <PlateScene items={items.map((i) => ({ key: i.id, img: i.img, scale: 1.15 }))} size={300} label={`${ids.length} / 3 on the plate`} />
          {ids.length > 0 && !api.locked && <p className="mt-3 text-center text-[12.5px] text-muted">Tap a food below to take it off.</p>}
          <div className="mt-2 flex flex-wrap justify-center gap-1.5">
            {items.map((i) => (
              <button key={i.id} onClick={() => take(i.id)} disabled={api.locked} className="rounded-full bg-tray px-2.5 py-1 text-[12px] font-semibold ring-1 ring-line hover:ring-ink disabled:opacity-60">
                {i.label} {!api.locked && "×"}
              </button>
            ))}
          </div>
        </div>
        {/* Jamie's morning — played after the answer is locked */}
        <div className="rounded-[24px] bg-night p-4 text-[#f8f1e4]">
          <div className="flex items-center justify-between text-[12.5px] text-[#f8f1e4]/60">
            <span>Jamie&rsquo;s energy, 8 am → noon</span>
            <span>exam 9–12</span>
          </div>
          <svg viewBox="0 0 300 125" className="mt-2 w-full">
            <rect x={75} y={0} width={225} height={122} fill="rgba(253,251,238,.06)" />
            <line x1="0" x2="300" y1={120 - 0.32 * 105} y2={120 - 0.32 * 105} stroke="#e9c9a8" strokeDasharray="4 5" strokeWidth="1" />
            {api.revealed ? (
              <motion.path d={path} fill="none" stroke={ok ? "#9fd39a" : "#ff8a7a"} strokeWidth="3.2" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.2, ease: "easeInOut" }} />
            ) : (
              <text x="150" y="66" textAnchor="middle" fontSize="11" fill="rgba(253,251,238,.55)">
                Lock in to play Jamie&rsquo;s morning
              </text>
            )}
            {["8", "9", "10", "11", "12"].map((h, i) => (
              <text key={h} x={i * 75} y={124} fontSize="8" fill="rgba(253,251,238,.5)" textAnchor={i === 0 ? "start" : i === 4 ? "end" : "middle"}>
                {h}
              </text>
            ))}
          </svg>
          <AnimatePresence>
            {api.revealed && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2 }} className="mt-2 flex items-center gap-3">
                <img src={endV > 0.32 ? ART.jamie.focused : ART.jamie.tired} alt="" className="illus h-24 w-auto" />
                <p className="text-[14px] leading-snug">{endV > 0.32 ? "11:30 — still focused on the last question." : "11:30 — foggy, stomach growling, re-reading the same question."}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      {d.ghostEl}
    </div>
  );
}

/* ═══════════════ T4 · Maya's two days (from v2 Part 2) ═══════════════ */

const PARTS3 = [
  { id: "basal", label: "Basal metabolism", color: "#34437f", mon: 6 },
  { id: "daily", label: "Daily movement", color: "#2c6a4c", mon: 2 },
  { id: "exercise", label: "Exercise", color: "#b4430f", mon: 1 },
] as const;

export function MayaDaysTask({ condition, onDone }: P) {
  return (
    <TaskFrame<Record<string, number>>
      id="T4-maya"
      kc="energy_use"
      condition={condition}
      portrait={ART.maya}
      who="Maya, same classes Monday and Tuesday"
      scenario={<>On Tuesday Maya also has a two-hour soccer practice. Here is Monday&rsquo;s energy use, in blocks.</>}
      prompt="Build Maya's Tuesday: add or remove blocks where her energy use changes."
      grade={(a) => {
        const ex = a.exercise ?? 1;
        const okEx = ex >= 3;
        const okBasal = (a.basal ?? 6) === 6;
        const okDaily = Math.abs((a.daily ?? 2) - 2) <= 1;
        return {
          correct: okEx && okBasal && okDaily,
          headline: okEx && okBasal ? "Tuesday's extra energy comes from the practice" : "Look again at which part changes",
          lines: [
            { tone: okEx ? "ok" : "wrong", text: okEx ? "Exercise grows: two hours of practice is the big change." : "The practice is two hours of purposeful exercise — that block should grow." },
            { tone: okBasal ? "ok" : "wrong", text: okBasal ? "Basal metabolism stays about the same from day to day." : "Basal metabolism (breathing, heartbeat, brain) doesn't jump because of one practice." },
            { tone: okDaily ? "ok" : "wrong", text: okDaily ? "Daily movement stays about the same — same classes, same walking." : "Same classes and walking, so daily movement stays about the same." },
          ],
        };
      }}
      scaffold="Think: what's different about Tuesday → which part of energy use is that → what stays the same."
      why="Your body uses energy in three parts: basal metabolism keeps you alive (the biggest part, about the same every day), daily movement covers walking and stairs, and purposeful exercise is planned activity. Tuesday adds two hours of exercise and nothing else, so Maya needs more fuel that day — a bigger lunch or a snack before practice."
      points={[
        { id: "ex", text: "Tuesday adds exercise (the practice)" },
        { id: "same", text: "Basal metabolism and daily movement stay about the same" },
        { id: "fuel", text: "So Maya needs more food that day, e.g. a snack before practice" },
      ]}
      onDone={onDone}
    >
      {(api) => <MayaBlocks api={api} />}
    </TaskFrame>
  );
}

export function MayaBlocks({ api }: { api: TaskApi<Record<string, number>> }) {
  const [t, setT] = useState<Record<string, number>>({ basal: 6, daily: 2, exercise: 1 });
  const [touched, setTouched] = useState(false);
  const change = (id: string, d: number) => {
    const n = { ...t, [id]: Math.max(0, Math.min(8, t[id] + d)) };
    setT(n);
    setTouched(true);
    api.set(n, true);
  };
  useEffect(() => {
    api.set(t, touched);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const Col = ({ title, v, edit, img }: { title: string; v: Record<string, number>; edit?: boolean; img: string }) => (
    <div className="flex flex-col items-center">
      <img src={img} alt="" className="illus h-28 w-auto object-contain" />
      <p className="mt-1 text-[14px] font-semibold">{title}</p>
      <div className="mt-3 flex w-[120px] flex-col-reverse gap-1">
        {PARTS3.map((p) => (
          <AnimatePresence key={p.id} initial={false}>
            {Array.from({ length: v[p.id] }).map((_, i) => (
              <motion.span key={`${p.id}-${i}`} layout initial={{ scale: 0.4, opacity: 0, y: -20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.4, opacity: 0 }} className="block h-4 rounded-md" style={{ background: p.color }} />
            ))}
          </AnimatePresence>
        ))}
      </div>
      <p className="mt-2 text-[12.5px] tabular-nums text-muted">{Object.values(v).reduce((a, b) => a + b, 0)} blocks</p>
      {edit && (
        <div className="mt-3 grid w-full gap-1.5">
          {PARTS3.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl bg-cream-2 px-2 py-1">
              <span className="flex items-center gap-1.5 text-[12px] font-semibold">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.color }} />
                {p.label}
              </span>
              <span className="flex items-center gap-1">
                {api.revealed && <Mark ok={p.id === "exercise" ? t.exercise >= 3 : p.id === "basal" ? t.basal === 6 : Math.abs(t.daily - 2) <= 1} className="!h-5 !w-5" />}
                <button disabled={api.locked} onClick={() => change(p.id, -1)} className="h-7 w-7 rounded-full bg-tray font-bold ring-1 ring-line hover:ring-ink disabled:opacity-40" aria-label={`Remove a ${p.label} block`}>
                  −
                </button>
                <button disabled={api.locked} onClick={() => change(p.id, 1)} className="h-7 w-7 rounded-full bg-tray font-bold ring-1 ring-line hover:ring-ink disabled:opacity-40" aria-label={`Add a ${p.label} block`}>
                  +
                </button>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
  return (
    <div className="grid grid-cols-2 items-start gap-4 sm:gap-10">
      <Col title="Monday: classes" v={{ basal: 6, daily: 2, exercise: 1 }} img={ART.jamie.focused} />
      <Col title="Tuesday: classes + practice" v={t} edit img={ART.jamie.run} />
    </div>
  );
}

/* ═══════════════ T5 · E2 Alex's protein spread ═══════════════ */

const PROT = [
  { id: "egg", label: "2 eggs", img: F("egg"), g: 12 },
  { id: "yogurt", label: "Greek yogurt", img: F("yogurt"), g: 17 },
  { id: "chicken", label: "Chicken, 1 palm", img: F("chicken"), g: 26 },
  { id: "beans", label: "Black beans", img: F("black-beans"), g: 8 },
  { id: "tofu", label: "Tofu, 1 palm", img: F("tofu"), g: 13 },
  { id: "powder", label: "Protein shake", img: F("protein-powder"), g: 24 },
];
const MEALS = [
  { id: "b", time: "8:00 am", what: "Toast + coffee", base: 4, imgs: [F("bread"), F("coffee")] },
  { id: "l", time: "12:30 pm", what: "Bagel + cream cheese", base: 8, imgs: [F("bagel-jam")] },
  { id: "d", time: "7:00 pm", what: "Big steak, potatoes", base: 60, imgs: [F("steak"), F("potato")] },
];

export function AlexProteinTask({ condition, onDone }: P) {
  return (
    <TaskFrame<Record<string, string[]>>
      id="E2"
      kc="protein_spread"
      condition={condition}
      portrait={ART.alex}
      who="Alex, lifts weights four times a week"
      scenario={<>Alex wants to build muscle and is starving by 10 am. Almost all of Alex&rsquo;s protein comes at dinner.</>}
      prompt="Drag protein foods onto the meals where they'll help Alex most."
      grade={(a) => {
        const g = (m: string) => MEALS.find((x) => x.id === m)!.base + (a[m] ?? []).reduce((s, id) => s + PROT.find((p) => p.id === id)!.g, 0);
        const okB = g("b") >= 15;
        const okL = g("l") >= 15;
        const okD = (a.d ?? []).length === 0;
        return {
          correct: okB && okL && okD,
          headline: `Breakfast ${g("b")} g · Lunch ${g("l")} g · Dinner ${g("d")} g`,
          lines: [
            { tone: okB ? "ok" : "wrong", text: okB ? "Breakfast now brings real protein — that's what fixes the 10 am hunger." : "Breakfast still has almost no protein, so the mornings stay empty." },
            { tone: okL ? "ok" : "wrong", text: okL ? "Lunch gets a real protein source too." : "Lunch still has very little protein." },
            { tone: okD ? "ok" : "wrong", text: okD ? "Nothing added at dinner, where there's already plenty." : "Dinner already had 60 g. More there piles protein where there's plenty — the body doesn't save it for tomorrow." },
          ],
        };
      }}
      hint="Is there a meal where Alex's muscles get very little? Is there one that already has more than the body can use at once?"
      solution={<>Add a protein food at <strong>breakfast</strong> (e.g. Greek yogurt or eggs) and at <strong>lunch</strong> (e.g. chicken or tofu), so each has 15 g or more. Add nothing at dinner.</>}
      explainPrompt="Why is spreading protein better than one big dinner?"
      why="Your body has no spare protein tank: extra protein at one meal isn't stored for the next, it's mostly used as energy. With 4 g, 8 g and 60 g, Alex's muscles get a real supply only once a day. Putting 15 g or more at breakfast and lunch spreads it out — and protein also keeps the morning from feeling empty."
      points={[
        { id: "store", text: "The body doesn't store extra protein for later" },
        { id: "where", text: "Breakfast and lunch are where protein is missing" },
        { id: "pile", text: "Adding more at dinner piles it where there's already plenty" },
      ]}
      onDone={onDone}
    >
      {(api) => <ProteinDay api={api} />}
    </TaskFrame>
  );
}

function ProteinDay({ api }: { api: TaskApi<Record<string, string[]>> }) {
  const [add, setAdd] = useState<Record<string, string[]>>({ b: [], l: [], d: [] });
  const d = useDrag(api.locked);
  const put = (meal: string, id: string) => {
    if ((add[meal] ?? []).length >= 2 || add[meal].includes(id)) return;
    const n = { ...add, [meal]: [...add[meal], id] };
    setAdd(n);
    api.set(n, Object.values(n).some((x) => x.length));
  };
  const take = (meal: string, id: string) => {
    if (api.locked) return;
    const n = { ...add, [meal]: add[meal].filter((x) => x !== id) };
    setAdd(n);
    api.set(n, Object.values(n).some((x) => x.length));
  };
  return (
    <div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {PROT.map((p) => (
          <FoodCard key={p.id} img={p.img} label={p.label} sub={`${p.g} g protein`} active={d.selected === p.id} disabled={api.locked} {...d.card(p.id, p.img, (z) => put(z, p.id))} />
        ))}
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {MEALS.map((m) => {
          const g = m.base + add[m.id].reduce((s, id) => s + PROT.find((p) => p.id === id)!.g, 0);
          const ok = m.id === "d" ? add.d.length === 0 : g >= 15;
          return (
            <div key={m.id} {...d.zone(m.id)} className={`relative rounded-[24px] border-2 p-3 transition-colors ${d.hot === m.id ? "border-ink bg-cream-2" : d.selected ? "cursor-pointer border-dashed border-ink/40" : "border-line"}`}>
              <div className="flex items-baseline justify-between">
                <p className="text-[13px] font-semibold text-red-2">{m.time}</p>
                {api.revealed && <Mark ok={ok} />}
              </div>
              <p className="text-[14px] font-semibold">{m.what}</p>
              <div className="relative mx-auto mt-1 h-[120px] w-[160px]">
                <img src={ART.plate} alt="" className="illus absolute inset-x-0 bottom-0 w-full" />
                {[...m.imgs, ...add[m.id].map((id) => PROT.find((p) => p.id === id)!.img)].map((src, i) => (
                  <motion.img key={src + i} src={src} alt="" className="illus absolute h-14 w-14 object-contain" style={{ left: `${10 + (i % 3) * 30}%`, top: `${12 + Math.floor(i / 3) * 34}%` }} initial={{ y: -50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 240, damping: 15 }} />
                ))}
              </div>
              <Meter label="Protein" value={g} max={80} color="var(--protein)" unit=" g" target={15} />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {add[m.id].map((id) => (
                  <button key={id} onClick={(e) => (e.stopPropagation(), take(m.id, id))} disabled={api.locked} className="rounded-full bg-cream-2 px-2 py-0.5 text-[11.5px] font-semibold hover:bg-line disabled:opacity-70">
                    + {PROT.find((p) => p.id === id)!.label} {!api.locked && "×"}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-[12px] text-muted">The thin line on each bar marks about 15 g — a real protein source at one meal.</p>
      {d.ghostEl}
    </div>
  );
}

/* ═══════════════ T6 · Taylor's vitamin C week ═══════════════ */

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const VSRC = [
  { id: "orange", label: "An orange", img: F("orange") },
  { id: "pepper", label: "Bell pepper", img: F("bell-pepper") },
  { id: "pill", label: "Big vitamin C pill", img: F("vitamins") },
];

export function VitCWeekTask({ condition, onDone }: P) {
  return (
    <TaskFrame<Record<string, string>>
      id="T6-vitc"
      kc="storage"
      condition={condition}
      portrait={ART.sam}
      who="Sam, busy week, almost no fruit or vegetables"
      scenario={<>Sam&rsquo;s plan right now: one big vitamin C pill on Sunday. You can change the plan — put a source on any day.</>}
      prompt="Plan Sam's vitamin C week so Sam is covered every day."
      grade={(a) => {
        const lvl = vitLevels(a);
        const low = lvl.filter((v) => v < 0.3).length;
        const pills = Object.values(a).filter((x) => x === "pill").length;
        return {
          correct: low <= 1,
          headline: low <= 1 ? "Covered almost every day" : `${low} days running low`,
          lines: [
            { tone: low <= 1 ? "ok" : "wrong", text: low <= 1 ? "A source most days keeps the level steady." : "On days with nothing, the level drops — vitamin C isn't stored." },
            ...(pills >= 3 ? [{ tone: "info" as const, text: "Pills every day work, but most of a big dose leaves in urine — and food also brings fiber and other nutrients." }] : []),
            ...(a.Sun === "pill" && Object.keys(a).length <= 2 ? [{ tone: "wrong" as const, text: "One big Sunday pill spikes the level, then it's mostly gone by Monday night." }] : []),
          ],
        };
      }}
      scaffold="Think: is vitamin C stored in the body → so how often do you need it."
      why="Vitamin C is water-soluble: your body uses what it needs and flushes most of the rest within a day or so. A huge Sunday dose spikes and then disappears. A regular supply — fruit or vegetables most days, like an orange or some bell pepper — keeps you covered. The same goes for most B vitamins."
      points={[
        { id: "water", text: "Vitamin C is water-soluble, so it isn't stored much" },
        { id: "flush", text: "A big dose mostly leaves the body within a day or so" },
        { id: "often", text: "So you need a source most days, ideally from food" },
      ]}
      onDone={onDone}
    >
      {(api) => <VitWeek api={api} />}
    </TaskFrame>
  );
}

export function vitLevels(a: Record<string, string>) {
  let v = 0.15;
  return DAYS.map((d) => {
    const s = a[d];
    v = v * 0.25 + (s === "pill" ? 1 : s ? 0.7 : 0);
    return Math.min(1, v);
  });
}

export function VitWeek({ api }: { api: TaskApi<Record<string, string>> }) {
  const [plan, setPlan] = useState<Record<string, string>>({ Sun: "pill" });
  const d = useDrag(api.locked);
  useEffect(() => {
    api.set(plan, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const put = (day: string, id: string) => {
    const n = { ...plan, [day]: id };
    setPlan(n);
    api.set(n, true);
  };
  const clear = (day: string) => {
    if (api.locked) return;
    const n = { ...plan };
    delete n[day];
    setPlan(n);
    api.set(n, true);
  };
  const lvl = vitLevels(plan);
  return (
    <div>
      <div className="flex flex-wrap justify-center gap-2">
        {VSRC.map((s) => (
          <FoodCard key={s.id} img={s.img} label={s.label} className="w-[104px]" active={d.selected === s.id} disabled={api.locked} {...d.card(s.id, s.img, (z) => put(z, s.id))} />
        ))}
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1.5">
        {DAYS.map((day, i) => {
          const s = plan[day];
          const src = VSRC.find((x) => x.id === s);
          return (
            <div key={day} {...d.zone(day)} className={`flex flex-col items-center rounded-2xl border-2 px-1 py-2 transition-colors ${d.hot === day ? "border-ink bg-cream-2" : d.selected ? "cursor-pointer border-dashed border-ink/40" : "border-line"}`}>
              <span className="text-[12px] font-semibold">{day}</span>
              {src ? (
                <button onClick={(e) => (e.stopPropagation(), clear(day))} disabled={api.locked} aria-label={`Remove ${src.label} from ${day}`} className="relative mt-1 grid h-14 w-14 place-items-center">
                  <motion.img key={src.id} src={src.img} alt={src.label} className="illus h-12 w-12 object-contain" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} />
                </button>
              ) : (
                <span className="mt-1 grid h-14 w-14 place-items-center text-[20px] text-line">+</span>
              )}
              {api.revealed && <Mark ok={lvl[i] >= 0.3} className="mt-1 !h-5 !w-5" />}
            </div>
          );
        })}
      </div>
      {/* the level in Sam's body, shown after locking in */}
      <div className="mt-3 rounded-2xl bg-cream-2 p-3">
        <p className="text-[12.5px] font-semibold">Vitamin C in Sam&rsquo;s body</p>
        <div className="mt-2 grid h-20 grid-cols-7 items-end gap-1.5">
          {lvl.map((v, i) => (
            <motion.span key={i} className="rounded-t-lg" style={{ background: v >= 0.3 ? "#e07a14" : "#d9c9b2" }} initial={{ height: 0 }} animate={{ height: api.revealed ? `${Math.max(6, v * 100)}%` : "6%" }} transition={{ delay: api.revealed ? 0.2 + i * 0.12 : 0, type: "spring", stiffness: 120, damping: 16 }} />
          ))}
        </div>
        {!api.revealed && <p className="mt-1 text-[12px] text-muted">Lock in to see the week play out.</p>}
      </div>
      {d.ghostEl}
    </div>
  );
}

export const _unused = MACRO;
