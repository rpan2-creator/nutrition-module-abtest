"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Condition } from "@/lib/session";
import { TaskFrame, type TaskApi } from "../v5/TaskFrame";
import { EnergyLabel } from "../v5/tasks1";
import { PORTIONS, Portions } from "../v5/tasks2";
import { F, FoodCard, Mark, useDrag } from "../v5/kit5";
import { DragDemo, EASE } from "./learn7";

/* ════════════════════════════════════════════════════════════════
   v7 scored items: P1–P5 (inside the slides) and T1.
   All run through TaskFrame: two tries, hint after the first,
   answer after the second; Version B explains before feedback.
   ════════════════════════════════════════════════════════════════ */

type Done = { onDone?: () => void };
const noop = () => {};

/* ─────────────── P1 · Read one label yourself ─────────────── */

const TRAIL = [
  { id: "carb", label: "Total carbohydrate", g: 15, need: 4, color: "var(--carb)" },
  { id: "protein", label: "Protein", g: 5, need: 4, color: "var(--protein)" },
  { id: "fat", label: "Total fat", g: 12, need: 9, color: "var(--fat)" },
];
type P1A = { tags: Record<string, number>; most: string | null };

export function P1Label({ onDone }: Done) {
  return (
    <TaskFrame<P1A>
      id="P1"
      kc="energy_calc"
      variant="inline"
      prompt="One bag of trail mix. Tag each row with its kcal per gram, then pick the nutrient that brings the most energy."
      grade={(a) => {
        const rows = TRAIL.filter((r) => a.tags[r.id] === r.need).length;
        const ok = rows === 3 && a.most === "fat";
        return { correct: ok, headline: ok ? "≈ 188 kcal, and most of it from fat" : rows === 3 ? "The tags are right. Look at the last step again." : `${rows} of 3 rows tagged right` };
      }}
      hint="Check the multiplier for each row: 4, 4 or 9 kcal per gram. Then compare the kcal, not the grams."
      solution={
        <>
          15 g × 4 = <strong>60</strong>, 5 g × 4 = <strong>20</strong>, 12 g × 9 = <strong>108</strong> → about <strong>188 kcal</strong>. Fat brings the most.
        </>
      }
      why="Fat has about 9 kcal per gram, more than twice carbohydrate or protein. So 12 g of fat brings more energy than 15 g of carbohydrate."
      points={[
        { id: "mult", text: "Carbohydrate and protein ≈ 4 kcal per gram, fat ≈ 9" },
        { id: "dense", text: "Fat has fewer grams here but brings the most energy" },
      ]}
      explainPrompt="Why does that nutrient bring the most energy here?"
      onDone={onDone ?? noop}
    >
      {(api) => <P1Board api={api} />}
    </TaskFrame>
  );
}

function P1Board({ api }: { api: TaskApi<P1A> }) {
  const [tags, setTags] = useState<Record<string, number>>({});
  const [most, setMost] = useState<string | null>(null);
  const push = (t: Record<string, number>, m: string | null) => api.set({ tags: t, most: m }, TRAIL.every((r) => t[r.id]) && !!m);
  const sub: TaskApi<Record<string, number>> = { ...api, answer: tags, set: (t) => (t ? (setTags(t), push(t, most)) : undefined) };
  return (
    <div>
      <EnergyLabel api={sub} rows={TRAIL} img={F("trail-mix")} caption="Trail mix, 1 bag (40 g)" />
      <div className="mt-4">
        <p className="text-[14.5px] font-semibold">Which brings the most energy?</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {TRAIL.map((r) => (
            <button
              key={r.id}
              type="button"
              disabled={api.locked}
              onClick={() => {
                setMost(r.id);
                push(tags, r.id);
              }}
              className={`flex items-center gap-2 rounded-full border-2 px-4 py-2 text-[14.5px] font-semibold transition-[border-color,background-color] duration-200 ${most === r.id ? "border-ink bg-ink text-white" : "border-line bg-porcelain hover:border-ink/40"}`}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: r.color }} />
              {r.label.replace("Total ", "")}
              {api.revealed && most === r.id && <Mark ok={r.id === "fat"} className="!h-5 !w-5" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─────────────── P2 · Which one lasts? ─────────────── */

const PAIRS2 = [
  { id: "fruit", a: { img: "orange", t: "A whole orange" }, b: { img: "orange-juice", t: "A glass of orange juice" }, right: "a", lever: "Whole, not juiced" },
  { id: "grain", a: { img: "cereal", t: "Frosted flakes" }, b: { img: "oatmeal", t: "Oatmeal" }, right: "b", lever: "Whole grain, not refined" },
  { id: "partner", a: { img: "toast-jam", t: "White toast with jam" }, b: { img: "toast-pb", t: "White toast with peanut butter" }, right: "b", lever: "A protein or fat partner" },
] as const;

export function P2Pairs({ onDone }: Done) {
  return (
    <TaskFrame<Record<string, string>>
      id="P2"
      kc="digestion_speed"
      variant="inline"
      prompt="For each pair, tap the one that gives steadier energy for longer."
      grade={(a) => {
        const n = PAIRS2.filter((p) => a[p.id] === p.right).length;
        return { correct: n === 3, headline: n === 3 ? "All three steady picks" : `${n} of 3 pairs right` };
      }}
      hint="For each pair, look for a lever: whole vs juiced, whole grain vs refined, or a partner food with protein or fat."
      solution={
        <ul className="grid gap-1">
          {PAIRS2.map((p) => (
            <li key={p.id}>
              <strong>{(p.right === "a" ? p.a : p.b).t}</strong>: {p.lever.toLowerCase()}.
            </li>
          ))}
        </ul>
      }
      why="Fiber, whole grains, and a partner with protein or fat all slow how fast sugar reaches your blood, so the energy lasts longer. You still get the carbohydrate."
      points={[
        { id: "whole", text: "Whole fruit lasts longer than juice" },
        { id: "grain", text: "Whole grains last longer than refined ones" },
        { id: "partner", text: "Adding protein or fat slows things down" },
      ]}
      explainPrompt="Pick one pair. What makes your choice last longer?"
      onDone={onDone ?? noop}
    >
      {(api) => <PairsBoard api={api} />}
    </TaskFrame>
  );
}

function PairsBoard({ api }: { api: TaskApi<Record<string, string>> }) {
  const [pick, setPick] = useState<Record<string, string>>({});
  return (
    <div className="grid gap-3">
      {PAIRS2.map((p) => (
        <div key={p.id} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          {(["a", "b"] as const).map((side, i) => {
            const x = p[side];
            const on = pick[p.id] === side;
            const show = api.revealed && (on || (api.solved && p.right === side));
            return (
              <motion.button
                key={side}
                type="button"
                disabled={api.locked}
                onClick={() => {
                  const n = { ...pick, [p.id]: side };
                  setPick(n);
                  api.set(n, PAIRS2.every((q) => n[q.id]));
                }}
                whileHover={api.locked ? undefined : { y: -2 }}
                className={`relative flex items-center gap-3 rounded-[20px] border-2 p-2 text-left transition-[border-color,background-color] duration-200 ${on ? "border-ink bg-cream-2" : "border-transparent bg-porcelain hover:border-ink/25"} ${i === 1 ? "col-start-3" : ""}`}
              >
                <img src={F(x.img)} alt="" className="illus h-14 w-14 shrink-0 object-contain" />
                <span className="text-[14px] font-semibold leading-tight">{x.t}</span>
                {show && <Mark ok={p.right === side} className="absolute -right-1.5 -top-1.5" />}
              </motion.button>
            );
          })}
          <span className="col-start-2 row-start-1 text-[12px] font-semibold text-muted">or</span>
        </div>
      ))}
    </div>
  );
}

/* ─────────────── P3 · Maya's practice day ─────────────── */

const MAYA_PARTS = [
  { id: "basal", t: "Basal metabolism", sub: "breathing, heartbeat, brain", kcal: 1400, color: "#34437f" },
  { id: "daily", t: "Daily movement", sub: "walking to class, stairs", kcal: 400, color: "#2c6a4c" },
  { id: "exercise", t: "Exercise", sub: "workouts, sports", kcal: 0, color: "#b4430f" },
];
const PRACTICE_KCAL = 550;
const EAT = [
  { id: "same", t: "Eat the same as on Monday", img: "meal" },
  { id: "more", t: "A bigger lunch, or a snack before practice", img: "banana" },
  { id: "skip", t: "Skip dinner so she feels light", img: "water" },
];
type MayaA = { seg: string | null; eat: string | null };

export function P3Maya({ onDone }: Done) {
  return (
    <TaskFrame<MayaA>
      id="P3"
      kc="energy_use"
      variant="inline"
      prompt="Maya has the same classes on Monday and Tuesday. On Tuesday she also has a 90-minute soccer practice. Drag the practice onto the part of her energy that grows, then choose how she should eat."
      grade={(a) => {
        const ok = a.seg === "exercise" && a.eat === "more";
        const n = (a.seg === "exercise" ? 1 : 0) + (a.eat === "more" ? 1 : 0);
        return { correct: ok, headline: ok ? "That's Maya's Tuesday" : `${n} of 2 steps right` };
      }}
      hint="Which part depends on what Maya does that day, and which stays about the same? Then: if the day uses more energy, what does her plate need?"
      solution={<>The practice goes into <strong>Exercise</strong>; basal metabolism and daily movement stay about the same. Tuesday uses about {PRACTICE_KCAL} kcal more, so Maya needs <strong>a bigger lunch or a snack before practice</strong>.</>}
      why="Your base energy barely changes from day to day, and neither does everyday movement. A practice adds to the exercise part, so on a practice day Maya needs more fuel, best eaten before practice, not skipped."
      points={[
        { id: "base", text: "Basal metabolism is the biggest part and stays about the same" },
        { id: "ex", text: "Only the exercise part grows on a practice day" },
        { id: "food", text: "So Maya should eat more that day, e.g. a snack before practice" },
      ]}
      explainPrompt="Which idea does your choice use, and why does it help Maya here?"
      onDone={onDone ?? noop}
    >
      {(api) => <MayaBoard api={api} />}
    </TaskFrame>
  );
}

function EnergyBar({ add, at, d, zones, revealed }: { add: number; at: string | null; d?: ReturnType<typeof useDrag>; zones?: boolean; revealed?: boolean }) {
  const total = MAYA_PARTS.reduce((s, p) => s + p.kcal, 0) + add;
  const max = 2500;
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
      <div className="flex h-[64px] w-[var(--bw)] overflow-hidden rounded-[16px] bg-cream-2 sm:w-[calc(var(--bw)-70px)]" style={{ ["--bw" as string]: `${(total / max) * 100}%`, transition: "width .7s cubic-bezier(.3,.7,.2,1)" }}>
        {MAYA_PARTS.map((p) => {
          const k = p.kcal + (at === p.id ? add : 0);
          return (
            <div
              key={p.id}
              {...(zones && d ? d.zone(p.id) : {})}
              className={`drop-zone relative flex min-w-[50px] items-center justify-center border-r-2 border-tray/80 px-1 text-center text-[11px] font-semibold leading-tight text-white sm:min-w-[64px] sm:text-[11.5px] ${zones ? "border-2" : ""}`}
              style={{ flexGrow: Math.max(k, 260), flexBasis: 0, background: p.color, transition: "flex-grow .7s cubic-bezier(.3,.7,.2,1)" }}
            >
              <span>
                <span className="hidden sm:inline">{p.t}</span>
                <span className="sm:hidden">{p.t.split(" ")[0]}</span>
                <span className="block text-[11px] font-normal opacity-80">{k ? `≈ ${k} kcal` : "0 kcal"}</span>
              </span>
              {revealed && at === p.id && <Mark ok={p.id === "exercise"} className="absolute -top-2 right-1" />}
            </div>
          );
        })}
      </div>
      <motion.p key={total} initial={{ opacity: 0.3 }} animate={{ opacity: 1 }} className="shrink-0 text-[13px] font-semibold tabular-nums text-muted">≈ {total.toLocaleString()} kcal</motion.p>
    </div>
  );
}

function MayaBoard({ api }: { api: TaskApi<MayaA> }) {
  const [seg, setSeg] = useState<string | null>(null);
  const [eat, setEat] = useState<string | null>(null);
  const d = useDrag(api.locked);
  const push = (s: string | null, e: string | null) => api.set({ seg: s, eat: e }, !!s && !!e);
  return (
    <div className="grid gap-4">
      <div className="grid items-center gap-3 sm:grid-cols-[92px_1fr]">
        <div className="flex items-center gap-2 sm:flex-col">
          <img src="/art/maya-desk.webp" alt="Maya in class" className="illus h-20 w-auto object-contain" />
          <p className="text-[13px] font-semibold">Monday</p>
        </div>
        <EnergyBar add={0} at={null} />
      </div>
      <div className="grid items-center gap-3 sm:grid-cols-[92px_1fr]">
        <div className="flex items-center gap-2 sm:flex-col">
          <img src="/art/maya-soccer.webp" alt="Maya at soccer practice" className="illus h-20 w-auto object-contain" />
          <p className="text-[13px] font-semibold">Tuesday</p>
        </div>
        <div data-demo="maya" className="relative">
          <EnergyBar add={seg ? PRACTICE_KCAL : 0} at={seg} d={d} zones revealed={api.revealed} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {!seg ? (
          <motion.button
            type="button"
            {...d.card("practice", "/art/maya-soccer.webp", (z) => {
              setSeg(z);
              push(z, eat);
            })}
            disabled={api.locked}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex cursor-grab items-center gap-2 rounded-full border-2 border-[#b4430f]/40 bg-tray py-1.5 pl-1.5 pr-4 text-[14px] font-semibold shadow-sm active:cursor-grabbing"
          >
            <img src="/art/maya-soccer.webp" alt="" className="illus h-9 w-9 object-contain" />
            90-min soccer practice · ≈ +{PRACTICE_KCAL} kcal
          </motion.button>
        ) : (
          !api.locked && (
            <button
              type="button"
              onClick={() => {
                setSeg(null);
                push(null, eat);
              }}
              className="rounded-full border border-line px-3 py-1.5 text-[13px] font-semibold text-muted hover:border-ink hover:text-ink"
            >
              Move the practice again
            </button>
          )
        )}
        <span className="text-[12.5px] text-muted">{seg ? "" : "Drag it onto Tuesday's bar, or tap it and then a part."}</span>
      </div>
      <div>
        <p className="text-[14.5px] font-semibold">So how should Maya eat on Tuesday?</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {EAT.map((e) => {
            const on = eat === e.id;
            return (
              <button
                key={e.id}
                type="button"
                disabled={api.locked}
                onClick={() => {
                  setEat(e.id);
                  push(seg, e.id);
                }}
                className={`relative flex items-center gap-2.5 rounded-[18px] border-2 p-2 text-left text-[13.5px] font-semibold leading-snug transition-[border-color,background-color] duration-200 ${on ? "border-ink bg-cream-2" : "border-transparent bg-porcelain hover:border-ink/25"}`}
              >
                <img src={F(e.img)} alt="" className="illus h-11 w-11 shrink-0 object-contain" />
                {e.t}
                {api.revealed && (on || (api.solved && e.id === "more")) && <Mark ok={e.id === "more"} className="absolute -right-1.5 -top-1.5" />}
              </button>
            );
          })}
        </div>
      </div>
      {d.ghostEl}
    </div>
  );
}

/* ─────────────── P4 · Size three servings (v6, scored) ─────────────── */

export function P4Portions({ onDone }: Done) {
  return (
    <TaskFrame<Record<string, string>>
      id="P4"
      kc="portion_estimation"
      variant="inline"
      prompt="You measured three servings with your hand. Pick the amount each one is closest to."
      grade={(a) => {
        const right = PORTIONS.filter((p) => a[p.id] === p.correct).length;
        return { correct: right === 3, headline: right === 3 ? "All three sized right" : `${right} of 3 sized right` };
      }}
      hint="Count the hand units first, then ask: what does one fist, one palm or one thumb equal?"
      solution={<>2 fists ≈ 2 cups, 2 palms ≈ 6 oz, 2 thumbs ≈ 2 tbsp.</>}
      why="Count the hand units and multiply: a fist is about 1 cup, a palm about 3 oz, a thumb about 1 tablespoon. Your hand grows with you, so it's a measuring tool you always have."
      points={[
        { id: "units", text: "Fist ≈ 1 cup, palm ≈ 3 oz, thumb ≈ 1 tbsp" },
        { id: "count", text: "Count the units, then multiply" },
      ]}
      explainPrompt="Pick one serving. How did you work out its amount?"
      onDone={onDone ?? noop}
    >
      {(api) => <Portions api={api} />}
    </TaskFrame>
  );
}

/* ─────────────── P4 · Measure with your hand ─────────────── */

const HANDS = [
  { id: "fist", img: "hand-fist", t: "Fist", amt: "≈ 1 cup" },
  { id: "palm", img: "hand-palm", t: "Palm", amt: "≈ 3 oz" },
  { id: "thumb", img: "hand-thumb", t: "Thumb", amt: "≈ 1 tbsp" },
  { id: "cupped", img: "hand-cupped", t: "Cupped hand", amt: "≈ 1 handful" },
];
const SERVINGS = [
  { id: "rice", img: "rice", t: "Cooked rice", hand: "fist" },
  { id: "chicken", img: "chicken", t: "Chicken breast", hand: "palm" },
  { id: "pb", img: "peanut-butter", t: "Peanut butter", hand: "thumb" },
  { id: "almonds", img: "almonds", t: "Almonds", hand: "cupped" },
];

export function P4Hands({ onDone }: Done) {
  return (
    <TaskFrame<Record<string, string>>
      id="P4"
      kc="portion_estimation"
      variant="inline"
      prompt="Match each serving to the hand that measures it."
      grade={(a) => {
        const n = SERVINGS.filter((s) => a[s.id] === s.hand).length;
        return { correct: n === 4, headline: n === 4 ? "All four matched" : `${n} of 4 matched` };
      }}
      hint="Think about size. A spread is small; a scoop of grain is big; a piece of meat is flat."
      solution={<>Rice → fist (1 cup). Chicken → palm (3 oz). Peanut butter → thumb (1 tbsp). Almonds → cupped hand (a handful).</>}
      why="Your hand grows with you, so it's a measuring cup you always have. Energy-dense foods like nut butters and oils need only a thumb-sized amount."
      points={[
        { id: "four", text: "Fist, palm, thumb and cupped hand each match a type of food" },
        { id: "fat", text: "Fats and spreads are measured in small amounts" },
      ]}
      explainPrompt="Pick one match. Why that hand for that food?"
      onDone={onDone ?? noop}
    >
      {(api) => <HandBoard api={api} />}
    </TaskFrame>
  );
}

function HandBoard({ api }: { api: TaskApi<Record<string, string>> }) {
  const [m, setM] = useState<Record<string, string>>({});
  const d = useDrag(api.locked);
  const put = (food: string, hand: string) => {
    const n: Record<string, string> = {};
    Object.entries(m).forEach(([f, h]) => {
      if (h !== hand && f !== food) n[f] = h;
    });
    n[food] = hand;
    setM(n);
    api.set(n, SERVINGS.every((s) => n[s.id]));
  };
  const free = SERVINGS.filter((s) => !m[s.id]);
  return (
    <div data-demo="hands" className="relative pt-11">
      {!api.locked && <DragDemo scope="hands" auto={false} />}
      <div className="flex min-h-[112px] flex-wrap justify-center gap-2">
        <AnimatePresence>
          {free.map((s) => (
            <motion.div key={s.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.3, ease: EASE }}>
              <FoodCard img={F(s.img)} label={s.t} className="w-[100px]" active={d.selected === s.id} disabled={api.locked} {...d.card(s.id, F(s.img), (z) => put(s.id, z))} />
            </motion.div>
          ))}
        </AnimatePresence>
        {free.length === 0 && !api.locked && <p className="self-center text-[13px] text-muted">Tap a food on a hand to move it again.</p>}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {HANDS.map((h) => {
          const food = SERVINGS.find((s) => m[s.id] === h.id);
          return (
            <div key={h.id} {...d.zone(h.id)} className="drop-zone relative flex min-h-[176px] flex-col items-center rounded-[22px] border-2 border-line bg-porcelain p-2.5 text-center">
              <img src={F(h.img)} alt="" className="illus h-16 w-16 object-contain" />
              <p className="text-[14px] font-semibold">{h.t}</p>
              <p className="text-[12px] text-muted">{h.amt}</p>
              <div className="mt-1.5 grid h-[62px] place-items-center">
                <AnimatePresence mode="popLayout">
                  {food ? (
                    <motion.button
                      key={food.id}
                      type="button"
                      disabled={api.locked}
                      onClick={(e) => {
                        e.stopPropagation();
                        const n = { ...m };
                        delete n[food.id];
                        setM(n);
                        api.set(n, false);
                      }}
                      initial={{ opacity: 0, y: -12, scale: 0.85 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.35, ease: EASE }}
                      className="relative flex items-center gap-1.5 rounded-full bg-tray py-1 pl-1 pr-3 text-[12.5px] font-semibold shadow-sm"
                    >
                      <img src={F(food.img)} alt="" className="illus h-10 w-10 object-contain" />
                      {food.t}
                      {api.revealed && <Mark ok={food.hand === h.id} className="absolute -right-2 -top-2 !h-5 !w-5" />}
                    </motion.button>
                  ) : (
                    <span className="text-[12px] text-muted/70">drop here</span>
                  )}
                </AnimatePresence>
              </div>
            </div>
          );
        })}
      </div>
      {d.ghostEl}
    </div>
  );
}

/* ─────────────── P5 · Heard on campus ─────────────── */

const CLAIMS3 = [
  { id: "vitc", text: "“One big vitamin C pill on Sunday covers the whole week.”", right: "false", idea: "Vitamin C isn't stored, so a weekly dose mostly leaves your body. (What your body needs)" },
  { id: "carbs", text: "“Skip carbs before practice so you don't feel heavy.”", right: "false", idea: "Carbohydrate is fuel. Pick a slow one or pair it, and eat a little earlier. (What makes a meal last)" },
  { id: "creatine", text: "“Beef has creatine, which helps short, hard exercise.”", right: "partly", idea: "Beef and fish do contain creatine, and it fuels short bursts. But your body makes its own, and a supplement is a question for a doctor or dietitian. (What's in your food)" },
];
const VERDICTS3 = [
  { id: "true", t: "True" },
  { id: "partly", t: "Partly true" },
  { id: "false", t: "False" },
];

export function P5Claims({ onDone }: Done) {
  return (
    <TaskFrame<Record<string, string>>
      id="P5"
      kc="claim_check"
      variant="inline"
      prompt="Your teammates said these. True, partly true, or false?"
      grade={(a) => {
        const n = CLAIMS3.filter((c) => a[c.id] === c.right).length;
        return { correct: n === 3, headline: n === 3 ? "All three judged right" : `${n} of 3 judged right` };
      }}
      hint="For each claim, think of the big idea it touches: what's in your food, what makes a meal last, or what your body stores. “Partly true” is a real option."
      solution={
        <ul className="grid gap-1.5">
          {CLAIMS3.map((c) => (
            <li key={c.id}>
              <strong>{VERDICTS3.find((v) => v.id === c.right)!.t}:</strong> {c.idea}
            </li>
          ))}
        </ul>
      }
      why={
        <ul className="grid gap-1.5">
          {CLAIMS3.map((c) => (
            <li key={c.id}>{c.idea}</li>
          ))}
        </ul>
      }
      points={[
        { id: "idea", text: "Each claim can be checked with one big idea from the module" },
        { id: "partly", text: "Some claims are partly true: the fact is right but the advice goes too far" },
      ]}
      explainPrompt="Pick one claim. Which idea from earlier tells you whether it's true?"
      onDone={onDone ?? noop}
    >
      {(api) => <ClaimBoard api={api} />}
    </TaskFrame>
  );
}

function ClaimBoard({ api }: { api: TaskApi<Record<string, string>> }) {
  const [a, setA] = useState<Record<string, string>>({});
  return (
    <div className="grid gap-2.5">
      {CLAIMS3.map((c, i) => (
        <motion.div key={c.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE, delay: i * 0.08 }} className="rounded-[20px] bg-porcelain p-3">
          <p className="text-[15px] font-medium leading-snug">{c.text}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {VERDICTS3.map((v) => {
              const on = a[c.id] === v.id;
              const show = api.revealed && (on || (api.solved && c.right === v.id));
              return (
                <button
                  key={v.id}
                  type="button"
                  disabled={api.locked}
                  onClick={() => {
                    const n = { ...a, [c.id]: v.id };
                    setA(n);
                    api.set(n, CLAIMS3.every((x) => n[x.id]));
                  }}
                  className={`relative rounded-full border-2 px-3.5 py-1.5 text-[13.5px] font-semibold transition-[border-color,background-color] duration-200 ${on ? "border-ink bg-ink text-white" : "border-line bg-tray hover:border-ink/40"}`}
                >
                  {v.t}
                  {show && <Mark ok={c.right === v.id} className="absolute -right-2 -top-2 !h-5 !w-5" />}
                </button>
              );
            })}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

/* ─────────────── T1 · Pack the pantry ─────────────── */

const BUCKETS = [
  { id: "carb", t: "Carbohydrate", color: "var(--carb)" },
  { id: "protein", t: "Protein", color: "var(--protein)" },
  { id: "fat", t: "Fat", color: "var(--fat)" },
  { id: "micro", t: "Vitamins & minerals", color: "var(--fiber)" },
] as const;
const PANTRY: { id: string; t: string; must: string[]; may?: string[]; why: string }[] = [
  { id: "milk", t: "Milk", must: ["carb", "protein", "micro"], may: ["fat"], why: "carbohydrate (milk sugar), protein and calcium, plus fat unless it's skim" },
  { id: "black-beans", t: "Black beans", must: ["carb", "protein", "micro"], why: "carbohydrate, protein and iron (and fiber)" },
  { id: "peanut-butter", t: "Peanut butter", must: ["protein", "fat"], may: ["carb", "micro"], why: "mostly fat, with protein (a little carbohydrate and magnesium too)" },
  { id: "salmon", t: "Salmon", must: ["protein", "fat", "micro"], why: "protein, omega-3 fat and vitamin D" },
  { id: "oatmeal", t: "Oatmeal", must: ["carb"], may: ["protein", "micro"], why: "mostly carbohydrate, with some protein, fiber and minerals" },
  { id: "banana", t: "Banana", must: ["carb", "micro"], why: "carbohydrate and potassium" },
  { id: "olive-oil", t: "Olive oil", must: ["fat"], may: ["micro"], why: "fat only (unsaturated), with a little vitamin E" },
  { id: "bell-pepper", t: "Bell pepper", must: ["micro"], may: ["carb"], why: "lots of vitamin C, and a little carbohydrate" },
];
type Shelf = Record<string, string[]>;
const exact = (p: (typeof PANTRY)[number], got: string[] = []) => p.must.every((r) => got.includes(r)) && got.every((r) => p.must.includes(r) || (p.may ?? []).includes(r));

export function T1Pantry({ condition, onDone }: { condition: Condition; onDone: () => void }) {
  return (
    <TaskFrame<Shelf>
      id="T1"
      kc="multi_roles"
      condition={condition}
      who="Jamie's dorm shelf"
      portrait="/art/jamie-focused.webp"
      scenario={<>Jamie is packing the shelf for the week. Some foods belong in more than one bucket.</>}
      prompt="Drag each food into every bucket it belongs to."
      grade={(a) => {
        const n = PANTRY.filter((p) => exact(p, a[p.id])).length;
        return { correct: n === PANTRY.length, headline: n === PANTRY.length ? "Every food in all its buckets" : `${n} of 8 foods complete` };
      }}
      hint="Some foods still have a job you haven't given them. Look again at foods from animals, beans and seeds."
      solution={
        <ul className="grid gap-1 sm:grid-cols-2">
          {PANTRY.map((p) => (
            <li key={p.id}>
              <strong>{p.t}:</strong> {p.why}
            </li>
          ))}
        </ul>
      }
      why="Most real foods bring more than one nutrient. Milk alone fills all four buckets. Asking “which roles does this food play?” instead of “is this a protein?” helps you see what a meal already has, and what it's missing."
      points={[
        { id: "multi", text: "One food can play several roles" },
        { id: "animal", text: "Animal foods, beans and nuts often bring protein and fat together" },
        { id: "micro", text: "Vitamins and minerals come inside everyday foods" },
      ]}
      explainPrompt="Pick one food you put in more than one bucket. What makes it belong in each?"
      onDone={onDone}
    >
      {(api) => <PantryBoard api={api} />}
    </TaskFrame>
  );
}

function PantryBoard({ api }: { api: TaskApi<Shelf> }) {
  const [s, setS] = useState<Shelf>({});
  const d = useDrag(api.locked);
  const upd = (n: Shelf) => {
    setS(n);
    api.set(n, PANTRY.every((p) => (n[p.id] ?? []).length > 0));
  };
  const put = (food: string, b: string) => {
    const cur = s[food] ?? [];
    if (cur.includes(b)) return;
    upd({ ...s, [food]: [...cur, b] });
  };
  const take = (food: string, b: string) => upd({ ...s, [food]: (s[food] ?? []).filter((x) => x !== b) });
  return (
    <div data-demo="pantry" className="relative pt-11">
      {!api.locked && <DragDemo scope="pantry" />}
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {PANTRY.map((p) => {
          const n = (s[p.id] ?? []).length;
          return (
            <div key={p.id} className="relative">
              <FoodCard img={F(p.id)} label={p.t} sub={n ? `in ${n} bucket${n > 1 ? "s" : ""}` : " "} active={d.selected === p.id} disabled={api.locked} {...d.card(p.id, F(p.id), (z) => put(p.id, z))} className="w-full" />
              {api.revealed && <Mark ok={exact(p, s[p.id])} className="absolute -right-1 -top-1" />}
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-center text-[12.5px] text-muted">Drag a food to a bucket, or tap a food and then a bucket. A food stays on the shelf, so you can add it to more buckets.</p>
      <div className="mt-4 grid grid-cols-2 gap-2.5 md:grid-cols-4">
        {BUCKETS.map((b) => {
          const inside = PANTRY.filter((p) => (s[p.id] ?? []).includes(b.id));
          return (
            <div key={b.id} {...d.zone(b.id)} className="drop-zone relative min-h-[118px] rounded-[24px] border-2 border-line bg-porcelain p-2.5 sm:min-h-[170px]">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ background: b.color }} />
                <p className="text-[14px] font-semibold leading-tight">{b.t}</p>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <AnimatePresence>
                  {inside.map((p) => (
                    <motion.button
                      key={p.id}
                      layout
                      type="button"
                      disabled={api.locked}
                      onClick={(e) => {
                        e.stopPropagation();
                        take(p.id, b.id);
                      }}
                      initial={{ opacity: 0, y: -10, scale: 0.85 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      transition={{ duration: 0.32, ease: EASE }}
                      title={api.locked ? p.t : `Take ${p.t} out`}
                      className="group flex items-center gap-1 rounded-full bg-tray py-0.5 pl-0.5 pr-2 text-[11.5px] font-semibold shadow-sm"
                    >
                      <img src={F(p.id)} alt="" className="illus h-7 w-7 object-contain" />
                      {p.t}
                      {!api.locked && <span className="text-muted group-hover:text-ink">×</span>}
                    </motion.button>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          );
        })}
      </div>
      {d.ghostEl}
    </div>
  );
}

/** Hook used by tasks to remember the first drag demo was shown. */
export function useOnce(key: string) {
  const r = useRef(false);
  useEffect(() => {
    try {
      r.current = sessionStorage.getItem(key) === "1";
    } catch {}
  }, [key]);
  return {
    seen: () => r.current,
    mark: () => {
      r.current = true;
      try {
        sessionStorage.setItem(key, "1");
      } catch {}
    },
  };
}
