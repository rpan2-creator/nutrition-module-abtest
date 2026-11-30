"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { Condition } from "@/lib/session";
import { TaskFrame, type TaskApi } from "./TaskFrame";
import { ART, F, Mark } from "./kit5";

/* ═══════════════════════════════════════════════════════════════
   Plan Jamie's whole day: drag meals along the day, choose what each
   one is, set water through the day and decide on supplements. Then
   watch Jamie's day play out.
   ═══════════════════════════════════════════════════════════════ */

type Size = "S" | "M" | "L";
type Food = { id: string; label: string; imgs: string[]; size: Size; fast?: boolean; fuel?: boolean };
const MENU: Food[] = [
  { id: "oats", label: "Oatmeal, milk, banana", imgs: [F("oatmeal"), F("milk"), F("banana")], size: "M" },
  { id: "eggs", label: "Eggs on toast + orange", imgs: [F("egg"), F("bread"), F("orange")], size: "M" },
  { id: "sandwich", label: "Turkey sandwich + apple", imgs: [F("sandwich"), F("apple")], size: "M" },
  { id: "bowl", label: "Rice, chicken, broccoli", imgs: [F("rice"), F("chicken"), F("broccoli")], size: "M" },
  { id: "salmon", label: "Salmon, rice, veg", imgs: [F("salmon"), F("brown-rice"), F("broccoli")], size: "M" },
  { id: "banana", label: "Banana + yogurt", imgs: [F("banana"), F("yogurt")], size: "S" },
  { id: "pbtoast", label: "Peanut-butter toast", imgs: [F("pb-toast")], size: "S" },
  { id: "pretzels", label: "Pretzels", imgs: [F("pretzels")], size: "S", fast: true },
  { id: "donut", label: "Doughnut + latte", imgs: [F("doughnut"), F("iced-latte")], size: "S", fast: true },
  { id: "chips", label: "Chips + soda", imgs: [F("chips"), F("soda")], size: "S", fast: true },
  { id: "burger", label: "Double burger + fries", imgs: [F("burger"), F("fries")], size: "L" },
  { id: "pasta", label: "Huge pasta plate", imgs: [F("spaghetti")], size: "L" },
  { id: "coffee", label: "Just a coffee", imgs: [F("coffee")], size: "S", fuel: false },
  { id: "energy", label: "Energy drink", imgs: [F("energy-drink")], size: "S", fuel: false, fast: true },
];
const food = (id: string) => MENU.find((m) => m.id === id)!;

const SUPPS = [
  { id: "none", label: "Nothing — food covers it", img: F("water") },
  { id: "multi", label: "Multivitamin instead of vegetables", img: F("vitamins") },
  { id: "shake", label: "Protein shake instead of lunch", img: F("protein-powder") },
  { id: "energy", label: "Energy drink before practice", img: F("energy-drink") },
  { id: "creatine", label: "Creatine, because a teammate takes it", img: F("vitamins") },
];

const WATER_SEG = [
  { id: "am", label: "Morning", sub: "7–12" },
  { id: "pm", label: "Afternoon", sub: "12–5" },
  { id: "pr", label: "Around practice", sub: "4–7" },
  { id: "eve", label: "Evening", sub: "7–11" },
] as const;

type Meal = { key: string; t: number; food: string | null };
type Plan = { meals: Meal[]; water: Record<string, number>; supp: string | null };

const START = 7;
const END = 24;
const SPAN = END - START;
const BLOCKS = [
  { from: 9, to: 12, label: "Class", kind: "class" },
  { from: 13, to: 16, label: "Class", kind: "class" },
  { from: 17, to: 19, label: "Soccer", kind: "practice" },
  { from: 23, to: 24, label: "Sleep", kind: "sleep" },
] as const;
const LOW = 0.3;

function bump(dt: number, f: Food) {
  if (dt <= 0 || f.fuel === false) return 0;
  const a = f.size === "S" ? 0.5 : f.size === "M" ? 0.75 : 0.95;
  const d = (f.size === "S" ? 3.4 : f.size === "M" ? 4.5 : 5.5) * (f.fast ? 0.6 : 1);
  const plateau = d * 0.55;
  if (dt < 0.6) return (a * dt) / 0.6;
  if (dt < plateau) return a;
  if (dt < d) return a * (1 - (dt - plateau) / (d - plateau));
  return 0;
}
function energyAt(t: number, meals: Meal[]) {
  let e = 0.15;
  for (const m of meals) if (m.food) e += bump(t - m.t, food(m.food));
  return Math.min(1, e);
}
const fmt = (t: number) => {
  const h = Math.floor(t);
  const m = Math.round((t - h) * 60);
  return `${((h + 11) % 12) + 1}:${m.toString().padStart(2, "0")} ${h < 12 || h === 24 ? "am" : "pm"}`;
};

type Moment = { id: string; at: string; title: string; ok: boolean; img: string; text: string };

function judge(p: Plan) {
  const meals = p.meals.filter((m) => m.food);
  const low = (a: number, b: number) => {
    for (let t = a; t < b; t += 0.25) if (energyAt(t, meals) < LOW) return true;
    return false;
  };
  const during = meals.find((m) => BLOCKS.some((b) => b.kind !== "sleep" && m.t >= b.from && m.t < b.to));
  const heavyBefore = meals.find((m) => food(m.food!).size !== "S" && m.t >= 15.75 && m.t < 17);
  const lateBig = meals.find((m) => food(m.food!).size === "L" && m.t >= 21);
  const fastAm = meals.find((m) => m.t < 9.5 && food(m.food!).fast);
  const water = p.water;
  const total = Object.values(water).reduce((a, b) => a + b, 0);
  const am = !low(9, 12);
  const heavyLunch = meals.find((m) => food(m.food!).size === "L" && m.t >= 11 && m.t < 14);
  const pm = !low(13, 16) && !heavyLunch;
  const pr = !low(17, 19) && !heavyBefore && !(p.supp === "energy");
  const bed = !lateBig && !low(20, 22.5);
  const hyd = total >= 6 && total <= 12 && (water.pr ?? 0) >= 2 && (water.eve ?? 0) <= 3;
  const supp = p.supp === "none";
  const lines: { tone: "ok" | "wrong" | "info"; text: string }[] = [];
  const moments: Moment[] = [
    {
      id: "am",
      at: "10:30 am",
      title: "Morning class",
      ok: am,
      img: am ? ART.jamie.focused : ART.jamie.tired,
      text: am
        ? "Breakfast is still doing its job — Jamie is sharp."
        : fastAm
          ? "The sugary breakfast faded by 10."
          : meals.some((m) => m.t < 9.5 && food(m.food!).fuel !== false)
            ? "Breakfast was too small to last until noon."
            : "Nothing in the tank since last night. Jamie can't focus.",
    },
    {
      id: "pm",
      at: "2:30 pm",
      title: "Afternoon class",
      ok: pm,
      img: pm ? ART.jamie.focused : ART.jamie.tired,
      text: pm ? "Lunch is lasting through the afternoon." : heavyLunch ? "A huge, greasy lunch — Jamie feels heavy and sleepy all afternoon." : meals.some((m) => m.t >= 11 && m.t < 13.5 && food(m.food!).fast) ? "A fast, sugary lunch faded by mid-afternoon." : "Jamie is running low in afternoon class.",
    },
    {
      id: "pr",
      at: "6:00 pm",
      title: "Soccer practice",
      ok: pr && hyd,
      img: pr && hyd ? ART.jamie.run : ART.jamie.exhausted,
      text: heavyBefore
        ? "A heavy meal right before practice is still sitting in Jamie's stomach."
        : p.supp === "energy"
          ? "The energy drink buzzed, then faded — and no real fuel came with it."
          : !pr
            ? "Jamie runs out of fuel halfway through practice."
            : !hyd
              ? "Fuel is fine, but Jamie is thirsty and flagging — not enough water around practice."
              : "A light snack before practice, water on the side: Jamie has legs until the end.",
    },
    {
      id: "bed",
      at: "11:00 pm",
      title: "Bedtime",
      ok: bed,
      img: lateBig ? ART.jamie.full : bed ? ART.jamie.sleep : ART.jamie.tired,
      text: lateBig ? "A huge late meal — too full to sleep." : bed ? "Dinner after practice, time to digest: Jamie sleeps well." : "Starving after practice with nothing to eat — vending machine at 10 pm.",
    },
  ];
  // the four moments are shown as illustrated cards above; the lines add what the cards don't
  if (during) lines.push({ tone: "wrong", text: `Jamie can't eat at ${fmt(during.t)} — that's during class or practice.` });
  lines.push({
    tone: hyd ? "ok" : "wrong",
    text: hyd
      ? `Water: ${total} glasses, spread out, with some around practice.`
      : total < 6
        ? `Water: only ${total} glasses — most students need more, especially on a practice day.`
        : (water.pr ?? 0) < 2
          ? "Water: drink some before and during practice, when you sweat it out."
          : (water.eve ?? 0) > 3
            ? "Water: most of it at night means a thirsty day and a night of bathroom trips."
            : `Water: ${total} glasses is a lot more than needed.`,
  });
  lines.push({
    tone: supp ? "ok" : "wrong",
    text: supp
      ? "Supplements: none needed — Jamie eats a varied diet and has no deficiency a doctor has found."
      : p.supp === "creatine"
        ? "Supplements: “a teammate takes it” isn't a reason. Creatine is a question for a doctor or dietitian, not a default."
        : "Supplements: that one replaces food or fuel. It can't do the job of a real meal or vegetables.",
  });
  return { ok: am && pm && pr && bed && hyd && supp && !during, moments, lines, good: moments.filter((m) => m.ok).length + (hyd ? 0 : 0) };
}


export function PlanDayTask({ condition, onDone }: { condition: Condition; onDone: () => void }) {
  return (
    <TaskFrame<Plan>
      id="T-day"
      kc="needs_timing"
      condition={condition}
      portrait={ART.jamie.focused}
      who="Jamie's Tuesday: class 9–12 and 1–4, soccer 5–7, bed at 11"
      scenario={<>Right now Jamie skips breakfast, grabs a burger at 12:30 and eats a huge pasta plate at 9:30 pm. Plan a better day: when Jamie eats, what, how much water, and whether any supplement makes sense.</>}
      prompt="Plan Jamie's whole day."
      lockLabel="Lock in and play Jamie's day"
      grade={(p) => {
        const j = judge(p);
        return { correct: j.ok, headline: j.ok ? "Jamie's whole day works" : `${j.moments.filter((m) => m.ok).length} of 4 moments go well`, lines: j.lines };
      }}
      hint="Play the day in your head: how long since Jamie last ate at each moment, and what's coming next? Check the water around practice, and whether a supplement can do a meal's job."
      solution={<>Breakfast around 8 (e.g. oatmeal), lunch around 12:30 (a normal-size meal), a small snack around 4:30, water before and during practice, dinner around 7:30 after practice, and no supplement.</>}
      explainPrompt="Which idea does your plan use, and why does it help Jamie here?"
      why={
        <>
          Two questions decide what helps: <strong>how long since Jamie last ate</strong> and <strong>what&rsquo;s coming next</strong>. Eating about every 4 hours keeps
          energy up through class. A light, mostly-carbohydrate snack in the half hour to hour before practice fuels it without a heavy stomach, and water before and during practice
          replaces what Jamie sweats out. A real dinner after practice helps recovery and leaves time to digest before bed. Supplements can&rsquo;t replace meals or
          vegetables; they&rsquo;re for gaps a doctor has found.
        </>
      }
      points={[
        { id: "gap", text: "No long gaps — something about every 4 hours" },
        { id: "practice", text: "A light snack shortly before practice, water around it" },
        { id: "night", text: "Dinner after practice, not a huge meal right before bed" },
        { id: "supp", text: "Supplements don't replace food" },
      ]}
      onDone={onDone}
    >
      {(api) => <Planner api={api} />}
    </TaskFrame>
  );
}

const P_SLOTS = [
  { key: "b", label: "Before class", times: [8] },
  { key: "l", label: "Lunch break", times: [12.5] },
  { key: "s", label: "Before practice", times: [16.5] },
  { key: "d", label: "After practice", times: [19.5, 21.5] },
] as const;
type Slots = Record<string, { food: string | null; t: number }>;
const toMeals = (sl: Slots): Meal[] => Object.entries(sl).filter(([, v]) => v.food).map(([k, v]) => ({ key: k, t: v.t, food: v.food }));

function Planner({ api }: { api: TaskApi<Plan> }) {
  const reduce = useReducedMotion();
  const [slots, setSlots] = useState<Slots>({ b: { food: null, t: 8 }, l: { food: "burger", t: 12.5 }, s: { food: null, t: 16.5 }, d: { food: "pasta", t: 21.5 } });
  const [plan, setPlan] = useState<Plan>({ meals: toMeals(slots), water: { am: 0, pm: 1, pr: 0, eve: 3 }, supp: null });
  const [open, setOpen] = useState<string | null>(null);
  const touched = useRef(false);
  const upd = (n: Plan) => {
    setPlan(n);
    touched.current = true;
    api.set(n, n.supp !== null);
  };
  const setSlot = (k: string, v: Partial<{ food: string | null; t: number }>) => {
    const ns = { ...slots, [k]: { ...slots[k], ...v } };
    setSlots(ns);
    upd({ ...plan, meals: toMeals(ns) });
  };
  useEffect(() => {
    api.set(plan, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const X = (t: number) => ((t - START) / SPAN) * 100;
  const meals = plan.meals;
  const path = useMemo(() => {
    let d = "";
    for (let t = START; t <= END; t += 0.25) d += `${d ? "L" : "M"}${(((t - START) / SPAN) * 600).toFixed(1)},${(120 - energyAt(t, meals) * 100).toFixed(1)} `;
    return d;
  }, [meals]);
  const j = api.revealed ? judge(plan) : null;

  // replay: Jamie walks the day, stopping at each moment
  const [step, setStep] = useState(-1);
  useEffect(() => {
    if (!api.revealed) {
      setStep(-1);
      return;
    }
    setStep(0);
    const ids = [1, 2, 3, 4].map((k) => setTimeout(() => setStep(k), k * 1500));
    return () => ids.forEach(clearTimeout);
  }, [api.revealed]);
  const walkerAt = [10.5, 14.5, 18, 23][Math.max(0, Math.min(3, step))];
  const cur = open ? slots[open] : null;

  return (
    <div className="grid gap-5">
      {/* 1 · meals */}
      <div className="rounded-[26px] bg-cream-2 p-3 sm:p-4">
        <p className="px-1 text-[14px] font-semibold">
          1 · Meals <span className="font-normal text-muted">— Jamie can eat at four times. Tap a time to choose what Jamie eats, or leave it empty.</span>
        </p>
        <div className="relative mt-2">
          <svg viewBox="0 0 600 125" preserveAspectRatio="none" className="h-[90px] w-full sm:h-[110px]" aria-label="Jamie's energy across the day">
            {BLOCKS.map((b) => (
              <rect key={b.from} x={(X(b.from) / 100) * 600} width={((b.to - b.from) / SPAN) * 600} y={0} height={122} fill={b.kind === "practice" ? "rgba(200,64,42,.1)" : b.kind === "sleep" ? "rgba(46,27,18,.16)" : "rgba(46,27,18,.05)"} />
            ))}
            <line x1="0" x2="600" y1={120 - LOW * 100} y2={120 - LOW * 100} stroke="#c8402a" strokeDasharray="4 5" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
            <motion.path d={path + "L600,122 L0,122 Z"} fill="rgba(184,110,0,.18)" animate={{ d: path + "L600,122 L0,122 Z" }} transition={{ duration: reduce ? 0 : 0.5 }} />
            <motion.path d={path} fill="none" stroke="#b86e00" strokeWidth="2.6" vectorEffect="non-scaling-stroke" animate={{ d: path }} transition={{ duration: reduce ? 0 : 0.5 }} />
          </svg>
          <AnimatePresence>
            {api.revealed && step >= 0 && (
              <motion.img key="walker" src={ART.jamie.run} alt="" className="illus pointer-events-none absolute -top-10 h-14 -translate-x-1/2" initial={{ opacity: 0, left: `${X(8)}%` }} animate={{ opacity: 1, left: `${X(walkerAt)}%` }} exit={{ opacity: 0 }} transition={{ duration: 1.1, ease: [0.45, 0, 0.2, 1] }} />
            )}
          </AnimatePresence>
        </div>
        <div className="relative mt-1 h-6">
          {BLOCKS.map((b) => (
            <span key={b.from} className={`absolute grid h-6 place-items-center overflow-hidden rounded-lg text-[10.5px] font-semibold ${b.kind === "practice" ? "bg-red/15 text-red-2" : b.kind === "sleep" ? "bg-night text-white" : "bg-ink/[.07] text-ink/70"}`} style={{ left: `${X(b.from)}%`, width: `${((b.to - b.from) / SPAN) * 100}%` }}>
              {b.kind === "sleep" ? "Zz" : b.label}
            </span>
          ))}
          {meals.map((m) => (
            <span key={m.key} className="absolute -top-1.5 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-tray bg-ink" style={{ left: `${X(m.t)}%` }} aria-hidden />
          ))}
        </div>
        <div className="relative mt-1 h-4 text-[10.5px] text-muted tabular-nums">
          {[7, 9, 11, 13, 15, 17, 19, 21, 23].map((h) => (
            <span key={h} className="absolute -translate-x-1/2" style={{ left: `${X(h)}%` }}>
              {((h + 11) % 12) + 1}
              {h === 7 ? "am" : h === 13 ? "pm" : ""}
            </span>
          ))}
        </div>

        {/* the four times */}
        <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
          {P_SLOTS.map((sl) => {
            const v = slots[sl.key];
            const f = v.food ? food(v.food) : null;
            const on = open === sl.key;
            return (
              <div key={sl.key} className={`rounded-[20px] border-2 bg-tray p-2.5 transition-colors duration-300 ${on ? "border-ink" : f ? "border-transparent" : "border-dashed border-line"}`}>
                <div className="flex items-baseline justify-between gap-1">
                  <p className="text-[13px] font-semibold leading-tight">{sl.label}</p>
                  {sl.times.length === 1 && <span className="text-[11.5px] tabular-nums text-muted">{fmt(sl.times[0])}</span>}
                </div>
                {sl.times.length > 1 && (
                  <div className="mt-1 flex gap-1" role="radiogroup" aria-label="Dinner time">
                    {sl.times.map((t) => (
                      <button key={t} type="button" role="radio" aria-checked={v.t === t} disabled={api.locked} onClick={() => setSlot(sl.key, { t })} className={`rounded-full px-2 py-0.5 text-[11.5px] font-semibold tabular-nums transition-colors ${v.t === t ? "bg-ink text-white" : "bg-cream-2 text-ink/70 hover:text-ink"}`}>
                        {fmt(t)}
                      </button>
                    ))}
                  </div>
                )}
                <button type="button" disabled={api.locked} onClick={() => setOpen(on ? null : sl.key)} className="mt-1.5 flex w-full items-center gap-2 rounded-xl bg-cream-2/60 p-1.5 text-left transition-colors hover:bg-cream-2" aria-expanded={on}>
                  <span className="relative grid h-11 w-14 shrink-0 place-items-center">
                    {f ? f.imgs.slice(0, 3).map((src, k) => <img key={src} src={src} alt="" className="illus absolute h-10 w-10 object-contain" style={{ left: f.imgs.length === 1 ? 8 : (k * 16) / Math.max(1, Math.min(3, f.imgs.length) - 1), top: k % 2 ? 3 : 0 }} />) : <span className="text-[22px] text-muted">+</span>}
                  </span>
                  <span className="min-w-0 flex-1 text-[12.5px] font-semibold leading-tight">
                    {f ? f.label : "Nothing — tap to add"}
                    {f && <span className="block text-[11px] font-normal text-muted">{f.size === "S" ? "snack" : f.size === "M" ? "meal" : "big meal"} · tap to change</span>}
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        {/* food picker for the open time */}
        <AnimatePresence>
          {open && cur && !api.locked && (
            <motion.div key={open} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35, ease: [0.3, 0.7, 0.2, 1] }} className="overflow-hidden">
              <div className="mt-3 rounded-2xl bg-tray p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13.5px] font-semibold">
                    {P_SLOTS.find((x) => x.key === open)!.label}, {fmt(cur.t)}: what does Jamie eat?
                  </p>
                  <button onClick={() => setOpen(null)} className="rounded-full border border-line px-3 py-1 text-[12px] font-semibold hover:border-ink">
                    Done
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-5">
                  <button onClick={() => setSlot(open, { food: null })} className={`flex flex-col items-center justify-center rounded-xl border-2 px-1 py-2 text-center text-[11.5px] font-semibold transition-colors ${cur.food === null ? "border-ink bg-cream-2" : "border-dashed border-line hover:border-ink/40"}`}>
                    <span className="text-[18px] text-muted">∅</span>
                    Nothing
                  </button>
                  {MENU.map((f) => {
                    const on = cur.food === f.id;
                    return (
                      <motion.button
                        key={f.id}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setSlot(open, { food: f.id })}
                        className={`flex flex-col items-center rounded-xl border-2 px-1 pb-1.5 pt-1 text-center transition-colors ${on ? "border-ink bg-cream-2" : "border-transparent bg-cream-2/50 hover:border-ink/25"}`}
                      >
                        <span className="relative h-10 w-14">
                          {f.imgs.map((src, k) => (
                            <img key={src} src={src} alt="" className="illus absolute h-10 w-10 object-contain" style={{ left: f.imgs.length === 1 ? "8px" : `${(k * 16) / Math.max(1, f.imgs.length - 1)}px`, top: k % 2 ? 3 : 0 }} />
                          ))}
                        </span>
                        <span className="mt-0.5 text-[11px] font-semibold leading-tight">{f.label}</span>
                        <span className="text-[10px] text-muted">{f.size === "S" ? "snack" : f.size === "M" ? "meal" : "big meal"}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {/* 2 · water */}
        <div className="rounded-[26px] bg-[#e4eef3] p-4">
          <p className="text-[14px] font-semibold">2 · Water, in glasses (about 250 ml each)</p>
          <div className="mt-3 grid gap-2">
            {WATER_SEG.map((w) => {
              const n = plan.water[w.id] ?? 0;
              return (
                <div key={w.id} className="flex items-center gap-2 rounded-xl bg-white/70 px-2.5 py-1.5">
                  <span className="w-[104px] shrink-0 text-[12.5px] font-semibold leading-tight">
                    {w.label}
                    <span className="block text-[11px] font-normal text-muted">{w.sub}</span>
                  </span>
                  <span className="flex min-h-[32px] flex-1 flex-wrap items-center gap-0.5">
                    <AnimatePresence>
                      {Array.from({ length: n }).map((_, k) => (
                        <motion.img key={k} src={F("water")} alt="" className="illus h-8 w-6 object-contain" initial={{ y: -20, opacity: 0, scale: 0.5 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.4 }} />
                      ))}
                    </AnimatePresence>
                  </span>
                  <button disabled={api.locked || n === 0} onClick={() => upd({ ...plan, water: { ...plan.water, [w.id]: n - 1 } })} className="h-7 w-7 rounded-full bg-tray font-bold ring-1 ring-line hover:ring-ink disabled:opacity-35" aria-label={`Less water, ${w.label}`}>
                    −
                  </button>
                  <button disabled={api.locked || n >= 5} onClick={() => upd({ ...plan, water: { ...plan.water, [w.id]: n + 1 } })} className="h-7 w-7 rounded-full bg-tray font-bold ring-1 ring-line hover:ring-ink disabled:opacity-35" aria-label={`More water, ${w.label}`}>
                    +
                  </button>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-[12px] text-muted">{Object.values(plan.water).reduce((a, b) => a + b, 0)} glasses so far · food brings some water too</p>
        </div>

        {/* 3 · supplements */}
        <div className="rounded-[26px] bg-cream-2 p-4">
          <p className="text-[14px] font-semibold">3 · Supplements — Jamie eats a varied diet and no doctor has found a deficiency</p>
          <div className="mt-3 grid gap-1.5">
            {SUPPS.map((s) => {
              const on = plan.supp === s.id;
              return (
                <motion.button
                  key={s.id}
                  whileTap={{ scale: 0.97 }}
                  disabled={api.locked}
                  onClick={() => upd({ ...plan, supp: s.id })}
                  aria-pressed={on}
                  className={`flex items-center gap-2.5 rounded-xl border-2 bg-tray px-2 py-1.5 text-left text-[13px] font-semibold transition-colors ${on ? "border-ink" : "border-transparent hover:border-ink/25"}`}
                >
                  <img src={s.img} alt="" className="illus h-8 w-8 object-contain" />
                  <span className="flex-1">{s.label}</span>
                  <span className={`mark round ${on ? "on" : ""}`} aria-hidden />
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      {!api.locked && (
        <p className="text-[13px] text-muted">
          {plan.supp === null ? "Choose a supplement option to lock in. " : ""}
          
        </p>
      )}

      {/* the replay: one big moment at a time */}
      <AnimatePresence>
        {j && step >= 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {j.moments.map((m, i) =>
              step >= i ? (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 40, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 150, damping: 15 }}
                  className={`relative flex flex-col overflow-hidden rounded-[26px] ${m.ok ? "bg-[#e3ecd4]" : "bg-[#f4dcd2]"}`}
                >
                  <div className="flex items-center justify-between px-4 pt-3">
                    <span className="font-display text-[22px] font-bold leading-none">{m.at}</span>
                    <Mark ok={m.ok} />
                  </div>
                  <p className="px-4 text-[13px] font-semibold text-muted">{m.title}</p>
                  <div className="relative mx-3 mt-2 grid h-44 place-items-center rounded-[20px] bg-white/55">
                    <motion.img
                      src={m.img}
                      alt=""
                      className="illus h-40 w-auto object-contain"
                      initial={{ scale: 0.6, rotate: -6 }}
                      animate={m.ok ? { scale: [0.6, 1.1, 1], rotate: [-6, 3, 0] } : { scale: 1, rotate: 0, x: [0, -6, 6, -3, 0] }}
                      transition={{ duration: 0.8 }}
                    />
                  </div>
                  <p className="px-4 pb-4 pt-2 text-[13.5px] leading-snug">{m.text}</p>
                </motion.div>
              ) : null,
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
