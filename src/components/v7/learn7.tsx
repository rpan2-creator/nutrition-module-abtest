"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { track } from "@/lib/track";
import { coachSay } from "@/lib/coach";
import { F } from "../v5/kit5";

/* ════════════════════════════════════════════════════════════════
   v7 teaching scenes (identical for A and B, never scored).
   Motion language: soft ease-out, small distances, no bouncing.
   ════════════════════════════════════════════════════════════════ */

export const EASE = [0.3, 0.7, 0.2, 1] as const;

function useGate(ok: boolean, onDone?: () => void) {
  const told = useRef(false);
  useEffect(() => {
    if (ok && !told.current) {
      told.current = true;
      onDone?.();
    }
  }, [ok, onDone]);
}

/* ─────────────── Idea 1 · Small amounts, big jobs ─────────────── */

export const SHELF = [
  { id: "unsat", icon: "olive-oil", name: "Unsaturated fat", tag: "incl. omega-3", tint: "#e9dcae", job: "The fat that's liquid at room temperature. Linked with better heart health. Omega-3s are a kind your body can't make, so they have to come from food.", foods: ["olive-oil", "walnuts", "salmon", "avocado"], store: "Stored as body fat, like any fat." },
  { id: "c", icon: "bell-pepper", name: "Vitamin C", tint: "#f6d2a8", job: "Helps wounds heal and helps you absorb iron from plants.", foods: ["bell-pepper", "orange", "raspberries", "broccoli"], store: "Not stored. You need some most days." },
  { id: "b", icon: "egg", name: "B vitamins", tag: "B2, B12…", tint: "#f1e2b8", job: "Help turn food into energy. B12 also keeps blood and nerves healthy.", foods: ["milk", "egg", "oatmeal", "salmon"], store: "Mostly not stored. B12 is the exception: it's only in animal foods or fortified foods, and the body keeps it for years." },
  { id: "d", icon: "salmon", name: "Vitamin D", tint: "#f4e3a3", job: "Helps you absorb calcium. Your skin makes it in sunlight, but very little in a northern winter.", foods: ["salmon", "egg", "milk"], store: "Stored in body fat." },
  { id: "iron", icon: "lentils", name: "Iron", tint: "#e7c3b5", job: "Carries oxygen in your blood. Running low makes you tired.", foods: ["steak", "lentils", "tofu", "cereal"], store: "Partly stored." },
  { id: "ca", icon: "milk", name: "Calcium", tint: "#ece5d6", job: "Builds bones and teeth and helps muscles contract.", foods: ["milk", "yogurt", "soy-milk"], store: "Stored in your bones." },
  { id: "k", icon: "banana", name: "Potassium & magnesium", tint: "#dfe5c4", job: "Keep muscles and nerves working normally.", foods: ["banana", "potato", "black-beans", "almonds"], store: "Your body keeps some, but you need them regularly from food." },
  { id: "cr", icon: "steak", name: "Creatine", tint: "#e8cfc2", job: "Fuels short, hard bursts of exercise. Your body also makes its own.", foods: ["steak", "salmon"], store: "Kept in your muscles. Ask a doctor or dietitian before taking a supplement." },
] as const;

export function NutrientShelf({ onDone }: { onDone?: () => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  useGate(seen.length >= 4, onDone);
  const cur = SHELF.find((s) => s.id === open);
  const pick = (id: string) => {
    setOpen(id);
    if (!seen.includes(id)) {
      const n = [...seen, id];
      setSeen(n);
      track({ phase: "learn", screen: "shelf", event_type: "click", item_id: `shelf-${id}`, meta: { opened: n.length } });
      if (n.length === 4) coachSay({ id: "shelf-4", text: "Nice. Your nutrient guide is open now, in the corner.", mood: "happy", gesture: "point" });
    }
  };
  return (
    <div className="w-full">
      {/* the shelf */}
      <div className="relative rounded-[28px] bg-[#e7d7bb] px-3 pb-3 pt-4 shadow-[inset_0_-10px_0_rgba(90,60,30,.12)]">
        <div className="grid grid-cols-4 gap-x-2 gap-y-5">
          {SHELF.map((s, i) => {
            const on = open === s.id;
            const was = seen.includes(s.id);
            return (
              <motion.button
                key={s.id}
                type="button"
                onClick={() => pick(s.id)}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: on ? -6 : 0 }}
                transition={{ duration: 0.45, ease: EASE, delay: i * 0.04 }}
                whileHover={{ y: -4 }}
                aria-pressed={on}
                className="group relative flex flex-col items-center"
              >
                {/* jar */}
                <span className={`relative grid h-[74px] w-full max-w-[86px] place-items-center rounded-[18px_18px_22px_22px] border-2 transition-[border-color,box-shadow] duration-300 ${on ? "border-ink shadow-[0_12px_20px_-12px_rgba(36,22,15,.55)]" : "border-white/70"}`} style={{ background: `linear-gradient(180deg, rgba(255,255,255,.65), ${s.tint})` }}>
                  <span className="absolute -top-2 left-1/2 h-3 w-3/5 -translate-x-1/2 rounded-md bg-[#b98a5a]" />
                  <img src={F(s.icon)} alt="" className="illus h-11 w-11 object-contain opacity-90 transition-transform duration-500 group-hover:scale-110" />
                  {was && <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-ok text-[10px] font-bold text-white">✓</span>}
                </span>
                <span className="mt-1.5 text-center text-[12px] font-semibold leading-tight">{s.name}</span>
                <span className="mt-1 h-1.5 w-[120%] rounded-full bg-[#b98a5a]/45" aria-hidden />
              </motion.button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 min-h-[188px]">
        <AnimatePresence mode="wait">
          {cur ? (
            <motion.div key={cur.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.35, ease: EASE }} className="rounded-[24px] bg-tray p-4">
              <p className="font-display text-[22px] font-bold leading-tight">
                {cur.name} {"tag" in cur && <span className="text-[14px] font-medium text-muted">({cur.tag})</span>}
              </p>
              <p className="mt-1 text-[15.5px] leading-relaxed">{cur.job}</p>
              <div className="mt-3 flex flex-wrap items-end gap-2">
                {cur.foods.map((f, i) => (
                  <motion.div key={f} initial={{ opacity: 0, y: 16, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.45, ease: EASE, delay: 0.08 + i * 0.07 }} className="flex flex-col items-center rounded-2xl bg-cream-2 px-2 py-1.5">
                    <img src={F(f)} alt="" className="illus h-14 w-14 object-contain" />
                    <span className="text-[11.5px] font-semibold capitalize">{f.replace(/-/g, " ")}</span>
                  </motion.div>
                ))}
              </div>
              <p className="mt-3 text-[13.5px] text-muted">
                <strong className="text-ink">Stored?</strong> {cur.store}
              </p>
            </motion.div>
          ) : (
            <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid h-[188px] place-items-center rounded-[24px] border-2 border-dashed border-line text-center text-[15px] text-muted">
              Tap a jar to see what it does and where to find it.
              <br />
              Open four to continue.
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <p className="mt-2 text-right text-[12.5px] text-muted">{Math.min(seen.length, 8)} of 8 opened</p>
    </div>
  );
}

/* ─────────────── Idea 2 · energy curves ─────────────── */

/** An illustrative energy curve over `hours` after eating. fast 0–1, slow 0–3, amount 0–2. */
export function curvePts({ fast, slow, amount = 1 }: { fast: number; slow: number; amount?: number }, hours = 4, n = 33) {
  const pts: number[] = [];
  const peakT = 0.35 + (1 - fast) * 0.5 + slow * 0.18;
  const dur = 0.9 + (1 - fast) * 0.9 + slow * 0.75;
  const amp = (0.42 + fast * 0.38 - slow * 0.06) * (0.7 + amount * 0.3);
  for (let k = 0; k < n; k++) {
    const t = (k / (n - 1)) * hours;
    const rise = 1 - Math.exp(-t / (peakT * 0.45));
    const fall = t > peakT ? Math.exp(-Math.pow((t - peakT) / dur, 2)) : 1;
    let v = 0.14 + amp * rise * fall;
    if (t > peakT + dur * 0.9) v -= fast * 0.05 * Math.min(1, (t - peakT - dur * 0.9) / 0.6);
    pts.push(Math.max(0.05, Math.min(0.98, v)));
  }
  return pts;
}

export function CurveSvg({ curves, hours = 4, low = 0.28, labels, height = 150, startLabel = "eat" }: { curves: { pts: number[]; color: string; dash?: boolean; label?: string }[]; hours?: number; low?: number; labels?: string[]; height?: number; startLabel?: string }) {
  const W = 320;
  const H = height;
  const toPath = (pts: number[]) => {
    const xy = pts.map((v, k) => [(k / (pts.length - 1)) * W, H - 14 - v * (H - 26)] as const);
    let d = `M${xy[0][0].toFixed(1)},${xy[0][1].toFixed(1)}`;
    for (let i = 0; i < xy.length - 1; i++) {
      const p0 = xy[Math.max(0, i - 1)];
      const p1 = xy[i];
      const p2 = xy[i + 1];
      const p3 = xy[Math.min(xy.length - 1, i + 2)];
      const c1x = p1[0] + (p2[0] - p0[0]) / 6;
      const c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6;
      const c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d;
  };
  const yLow = H - 14 - low * (H - 26);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" role="img" aria-label="Energy over the hours after eating">
      <line x1="0" x2={W} y1={yLow} y2={yLow} stroke="var(--line)" strokeDasharray="4 5" />
      <text x={W} y={yLow - 5} textAnchor="end" fontSize="10" fill="var(--muted)">
        running low
      </text>
      {curves.map((c, i) => (
        <motion.path key={i} d={toPath(c.pts)} initial={false} animate={{ d: toPath(c.pts) }} transition={{ duration: 0.7, ease: EASE }} fill="none" stroke={c.color} strokeWidth={c.dash ? 2 : 3.4} strokeDasharray={c.dash ? "5 6" : undefined} strokeLinecap="round" />
      ))}
      {(labels ?? Array.from({ length: hours + 1 }, (_, h) => (h === 0 ? startLabel : `${h} h`))).map((l, i, a) => (
        <text key={i} x={(i / (a.length - 1)) * W} y={H} fontSize="10" fill="var(--muted)" textAnchor={i === 0 ? "start" : i === a.length - 1 ? "end" : "middle"}>
          {l}
        </text>
      ))}
    </svg>
  );
}

/** How long a curve stays above "running low", in hours. */
export function lastsHours(pts: number[], hours = 4, low = 0.28) {
  let last = 0;
  pts.forEach((v, k) => {
    if (v >= low) last = (k / (pts.length - 1)) * hours;
  });
  return last;
}

const LEVERS = [
  { id: "orange", label: "Swap the juice for a whole orange", lever: "Whole, not juiced", from: "orange-juice", to: "orange", fast: -0.25, slow: 0.35 },
  { id: "oats", label: "Swap frosted cereal for oatmeal", lever: "Whole grain, not refined", from: "cereal", to: "oatmeal", fast: -0.25, slow: 0.45 },
  { id: "egg", label: "Add an egg", lever: "Add protein", to: "egg", fast: -0.1, slow: 0.65 },
  { id: "pb", label: "Add a spoon of peanut butter", lever: "Add some fat", to: "peanut-butter", fast: -0.08, slow: 0.55 },
] as const;

export function SlowLab({ onDone }: { onDone?: () => void }) {
  const [on, setOn] = useState<Record<string, boolean>>({});
  const [tried, setTried] = useState<string[]>([]);
  useGate(tried.length >= 3, onDone);
  const p = useMemo(() => {
    let fast = 0.92;
    let slow = 0;
    LEVERS.forEach((l) => {
      if (on[l.id]) {
        fast += l.fast;
        slow += l.slow;
      }
    });
    return { fast: Math.max(0.15, fast), slow };
  }, [on]);
  const base = useMemo(() => curvePts({ fast: 0.92, slow: 0 }), []);
  const cur = useMemo(() => curvePts(p), [p]);
  const hrs = lastsHours(cur);
  const plate = [on.oats ? "oatmeal" : "cereal", on.orange ? "orange" : "orange-juice", ...(on.egg ? ["egg"] : []), ...(on.pb ? ["peanut-butter"] : [])];
  const flip = (id: string) => {
    setOn((o) => ({ ...o, [id]: !o[id] }));
    if (!tried.includes(id)) setTried((t) => [...t, id]);
    track({ phase: "learn", screen: "slow-lab", event_type: "click", item_id: `lever-${id}` });
  };
  return (
    <div className="grid w-full gap-4 md:grid-cols-[1fr_1.1fr]">
      <div className="rounded-[26px] bg-tray p-4">
        <p className="text-[13px] font-semibold text-muted">Breakfast</p>
        <div className="relative mt-1 flex h-[132px] items-end justify-center gap-1">
          <AnimatePresence initial={false}>
            {plate.map((f) => (
              <motion.img layout key={f} src={F(f)} alt={f.replace(/-/g, " ")} className="illus h-[92px] w-[92px] object-contain" initial={{ opacity: 0, y: -18, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.9 }} transition={{ duration: 0.45, ease: EASE }} />
            ))}
          </AnimatePresence>
        </div>
        <div className="mt-3 grid gap-2">
          {LEVERS.map((l) => (
            <button key={l.id} type="button" role="switch" aria-checked={!!on[l.id]} onClick={() => flip(l.id)} className={`flex items-center gap-3 rounded-2xl border px-3 py-2 text-left transition-colors duration-300 ${on[l.id] ? "border-ok bg-ok-tint" : "border-line bg-porcelain hover:border-ink/40"}`}>
              <span className={`relative h-6 w-10 shrink-0 rounded-full transition-colors duration-300 ${on[l.id] ? "bg-ok" : "bg-ink/20"}`}>
                <motion.span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow" animate={{ left: on[l.id] ? 18 : 2 }} transition={{ duration: 0.3, ease: EASE }} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14.5px] font-semibold leading-tight">{l.label}</span>
                <span className="block text-[12.5px] text-muted">{l.lever}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col rounded-[26px] bg-tray p-4">
        <div className="flex items-baseline justify-between">
          <p className="text-[13px] font-semibold text-muted">Energy after breakfast</p>
          <motion.p key={hrs.toFixed(1)} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} className="font-display text-[22px] font-bold tabular-nums">
            ≈ {hrs.toFixed(1)} h
          </motion.p>
        </div>
        <CurveSvg curves={[{ pts: base, color: "var(--line)", dash: true }, { pts: cur, color: hrs >= 3 ? "var(--ok)" : "var(--carb)" }]} />
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-0 w-5 border-t-2 border-dashed border-line" /> cereal + juice
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-[3px] w-5 rounded bg-ok" /> your breakfast
          </span>
        </div>
        <p className="mt-auto pt-3 text-[14.5px] leading-relaxed">
          {tried.length === 0
            ? "Flip a switch and watch the curve."
            : hrs >= 3
              ? "Same carbohydrate fuel, but it arrives more slowly and lasts longer."
              : "Better. Try another switch."}
        </p>
      </div>
    </div>
  );
}

/** Two pictures of the same food, whole vs juiced, to show fiber = volume. */
/*
  Same energy, two foods. Two quick questions, answered by tapping a card:
  1) which keeps you full longer?  2) which would you finish faster?
  Nothing is picked until the learner taps. Each answer reveals the fact behind it.
*/
const FIBER_FOODS = [
  { id: "whole", img: "orange", n: 3, t: "3 whole oranges", fiber: "9 g fiber" },
  { id: "juice", img: "orange-juice", n: 1, t: "1 large glass of juice", fiber: "under 1 g fiber" },
] as const;
const FIBER_QS = [
  {
    q: "Which one keeps you full longer?",
    right: "whole",
    yes: "Right. The oranges: fiber takes up room in your stomach and slows digestion, so the same energy fills you more.",
    no: "It's the oranges. Fiber takes up room in your stomach and slows digestion, so the same energy fills you more.",
  },
  {
    q: "Which one would you finish faster?",
    right: "juice",
    yes: "Right. The juice goes down in a few gulps: the fiber that made you chew has been squeezed out.",
    no: "It's the juice. It goes down in a few gulps: the fiber that made you chew has been squeezed out.",
  },
] as const;

export function FiberVolume({ onDone }: { onDone?: () => void }) {
  const [picks, setPicks] = useState<(string | null)[]>([null, null]);
  const step = picks[0] == null ? 0 : picks[1] == null ? 1 : 2;
  useGate(step === 2, onDone);
  const shownFiber = picks[0] != null; // fiber amounts appear after the first answer
  const pick = (id: string) => {
    if (step > 1) return;
    setPicks((p) => p.map((v, i) => (i === step ? id : v)));
    track({ phase: "learn", screen: "fiber", event_type: "click", item_id: `fiber-q${step + 1}`, response: id, correct: id === FIBER_QS[step === 0 ? 0 : 1].right, kc: "digestion_speed" });
  };
  const q = FIBER_QS[Math.min(step, 1)];
  return (
    <div className="w-full rounded-[26px] bg-tray p-4">
      {/* question header */}
      <div className="flex items-center justify-between gap-3">
        <AnimatePresence mode="wait">
          <motion.p key={step} className="font-display text-[19px] font-bold leading-tight" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3, ease: EASE }}>
            {step < 2 ? q.q : "Same energy, very different meal."}
          </motion.p>
        </AnimatePresence>
        <div className="flex shrink-0 gap-1.5" aria-label={`Question ${Math.min(step + 1, 2)} of 2`}>
          {[0, 1].map((i) => (
            <span key={i} className={`h-2 w-6 rounded-full transition-colors duration-300 ${picks[i] ? "bg-ink" : i === step ? "bg-ink/35" : "bg-ink/10"}`} />
          ))}
        </div>
      </div>
      <p className="mt-0.5 text-[13px] text-muted">{step < 2 ? "Both have about 190 kcal. Tap a card to answer." : "Both have about 190 kcal."}</p>

      {/* the two foods are the answer buttons */}
      <div className="mt-3 grid grid-cols-2 gap-3">
        {FIBER_FOODS.map((x) => {
          const mine = step < 2 && picks[step] === x.id;
          return (
            <motion.button
              key={x.id}
              type="button"
              onClick={() => pick(x.id)}
              disabled={step > 1}
              whileHover={step < 2 ? { y: -3 } : undefined}
              whileTap={step < 2 ? { scale: 0.97 } : undefined}
              aria-label={step < 2 ? `${x.t}: ${q.q}` : x.t}
              className={`relative rounded-[22px] border-2 bg-porcelain p-3 text-center transition-colors duration-300 ${mine ? "border-ink" : "border-transparent"} ${step < 2 ? "cursor-pointer shadow-[0_10px_22px_-16px_rgba(46,27,18,.55)] hover:border-ink/30" : "cursor-default"}`}
            >
              <div className="flex h-[96px] items-end justify-center overflow-hidden px-2">
                {Array.from({ length: x.n }).map((_, k) => (
                  <motion.img key={k} src={F(x.img)} alt="" className={`illus object-contain ${x.n > 1 ? "-mx-3 h-[56px] w-[56px] sm:h-[72px] sm:w-[72px]" : "h-[80px] w-[80px]"}`} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, ease: EASE, delay: k * 0.1 }} />
                ))}
              </div>
              <p className="mt-1 text-[14px] font-semibold">{x.t}</p>
              <p className="text-[12.5px] text-muted">
                ≈ 190 kcal
                <AnimatePresence>
                  {shownFiber && (
                    <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-semibold text-ink">
                      {" "}· {x.fiber}
                    </motion.span>
                  )}
                </AnimatePresence>
              </p>
              {/* answer stamps */}
              <div className="mt-2 flex min-h-[22px] flex-wrap justify-center gap-1">
                {FIBER_QS.map((fq, i) =>
                  picks[i] != null && fq.right === x.id ? (
                    <motion.span key={i} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="rounded-full bg-ok-tint px-2 py-0.5 text-[11.5px] font-semibold text-ok">
                      {i === 0 ? "Fuller for longer" : "Finished faster"}
                    </motion.span>
                  ) : null,
                )}
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* feedback for the latest answer */}
      <div className="mt-3 min-h-[64px]">
        <AnimatePresence mode="wait">
          {[1, 0].map((i) => {
            const p = picks[i];
            if (p == null || (i === 0 && picks[1] != null)) return null;
            const ok = p === FIBER_QS[i].right;
            return (
              <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.35, ease: EASE }} className={`rounded-2xl px-4 py-3 text-[14px] leading-relaxed ${ok ? "bg-ok-tint" : "bg-wrong-tint"}`}>
                {ok ? FIBER_QS[i].yes : FIBER_QS[i].no}
                {i === 0 && <span className="mt-1 block text-[12.5px] font-semibold text-muted">Next question above ↑</span>}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ─────────────── Idea 3 · protein is used, not stored ─────────────── */

export function ProteinSpread({ onDone }: { onDone?: () => void }) {
  // share of 75 g eaten at dinner: 0.15 … 0.9
  const [dinner, setDinner] = useState(0.86);
  const [moved, setMoved] = useState(false);
  useGate(moved && dinner < 0.5, onDone);
  const total = 75;
  const d = Math.round(total * dinner);
  const rest = total - d;
  const meals = [
    { t: "Breakfast", g: Math.round(rest / 2), at: 0.12 },
    { t: "Lunch", g: rest - Math.round(rest / 2), at: 0.45 },
    { t: "Dinner", g: d, at: 0.8 },
  ];
  const lit = meals.map((m) => Math.min(1, m.g / 25));
  return (
    <div className="w-full rounded-[26px] bg-tray p-4">
      <div className="grid grid-cols-3 gap-3">
        {meals.map((m, i) => (
          <div key={m.t} className="flex flex-col items-center">
            <div className="relative grid h-[96px] w-full place-items-center rounded-[20px] bg-cream-2">
              <div className="flex flex-wrap-reverse justify-center gap-[3px] px-2" style={{ maxWidth: 96 }}>
                {Array.from({ length: Math.round(m.g / 5) }).map((_, k) => (
                  <motion.span key={k} layout className="h-3 w-3 rounded-[4px]" style={{ background: "var(--protein)" }} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3, ease: EASE }} />
                ))}
              </div>
            </div>
            <p className="mt-1 text-[13.5px] font-semibold">{m.t}</p>
            <p className="font-display text-[20px] font-bold tabular-nums">{m.g} g</p>
          </div>
        ))}
      </div>
      {/* muscle supply timeline */}
      <div className="mt-3">
        <p className="text-[12.5px] font-semibold text-muted">Muscles getting protein through the day</p>
        <div className="relative mt-1.5 h-4 overflow-hidden rounded-full bg-cream-2">
          {meals.map((m, i) => (
            <motion.span key={m.t} className="absolute inset-y-0 rounded-full" style={{ left: `${m.at * 100 - 6}%`, width: "26%", background: "var(--ok)" }} animate={{ opacity: 0.12 + lit[i] * 0.88 }} transition={{ duration: 0.5, ease: EASE }} />
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-muted">
          <span>8 am</span>
          <span>noon</span>
          <span>6 pm</span>
          <span>11 pm</span>
        </div>
      </div>
      <div className="mt-4">
        <p className="text-[14px] font-semibold">Drag the dot to the right to move protein from dinner to breakfast and lunch.</p>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={(0.86 - dinner) / (0.86 - 0.34)}
          onChange={(e) => {
            setDinner(0.86 - Number(e.target.value) * (0.86 - 0.34));
            setMoved(true);
          }}
          className="range mt-2 w-full"
          aria-label="How spread out the protein is"
        />
        <div className="mt-1 flex justify-between text-[12px] font-semibold text-muted">
          <span>All at dinner</span>
          <span>Spread across the day</span>
        </div>
      </div>
      <p className="mt-2 text-[14px] leading-relaxed text-muted">{dinner > 0.6 ? "Most of it lands at once. Your body can't save the extra for tomorrow morning." : "Now each meal brings some, so muscles get a supply after every meal."}</p>
    </div>
  );
}

/* Two flip cards: used up vs stored */
export function KeepOrUse({ onDone }: { onDone?: () => void }) {
  const [flip, setFlip] = useState<Record<string, boolean>>({});
  useGate(!!flip.c && !!flip.d, onDone);
  const cards = [
    { id: "c", name: "Vitamin C", q: "Big dose on Sunday. Covered all week?", a: "No. Vitamin C isn't stored: what you don't use soon leaves in urine. Eat some most days.", img: "orange", tone: "bg-wrong-tint" },
    { id: "d", name: "Vitamin D", q: "Some sun and salmon this week. Any left for next week?", a: "Yes. Vitamin D is stored in body fat, so your body can draw on it later. That's also why very high doses can build up.", img: "salmon", tone: "bg-ok-tint" },
  ];
  return (
    <div className="grid w-full grid-cols-2 gap-3">
      {cards.map((c) => (
        <button key={c.id} type="button" onClick={() => setFlip((f) => ({ ...f, [c.id]: !f[c.id] }))} className="group relative min-h-[230px] [perspective:900px]" aria-pressed={!!flip[c.id]}>
          <motion.div className="relative grid h-full min-h-[230px] w-full [transform-style:preserve-3d]" animate={{ rotateY: flip[c.id] ? 180 : 0 }} transition={{ duration: 0.6, ease: EASE }}>
            <div className="flex flex-col items-center justify-center rounded-[24px] bg-tray p-4 text-center [backface-visibility:hidden] [grid-area:1/1]">
              <img src={F(c.img)} alt="" className="illus h-20 w-20 object-contain transition-transform duration-500 group-hover:scale-105" />
              <p className="font-display mt-2 text-[20px] font-bold">{c.name}</p>
              <p className="mt-1 text-[14px] leading-snug">{c.q}</p>
              <p className="mt-2 text-[12px] text-muted">Tap to flip</p>
            </div>
            <div className={`flex items-center rounded-[24px] p-4 text-left [grid-area:1/1] text-[14.5px] leading-relaxed [backface-visibility:hidden] [transform:rotateY(180deg)] ${c.tone}`}>{c.a}</div>
          </motion.div>
        </button>
      ))}
    </div>
  );
}

/**
 * "Show me": a soft ghost hand lifts the first card and carries it to the
 * first drop zone, then fades. Shows only the gesture, never an answer
 * (it always demonstrates on a neutral zone the learner can undo).
 */
export function DragDemo({ scope, auto = true, label = "Show me how" }: { scope: string; auto?: boolean; label?: string }) {
  const [run, setRun] = useState(0);
  const [path, setPath] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const played = useRef(false);
  const host = useRef<HTMLDivElement>(null);
  const start = () => {
    const root = document.querySelector(`[data-demo="${scope}"]`);
    const from = root?.querySelector("[data-picked], button[style*='touch-action']") as HTMLElement | null;
    const to = root?.querySelector("[data-zone]") as HTMLElement | null;
    const h = host.current?.getBoundingClientRect();
    if (!from || !to || !h) return;
    const a = from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    setPath({ x0: a.left + a.width / 2 - h.left, y0: a.top + a.height / 2 - h.top, x1: b.left + b.width / 2 - h.left, y1: b.top + Math.min(b.height / 2, 70) - h.top });
    setRun((r) => r + 1);
    coachSay({ id: "demo-drag", text: "Like this: press, drag, and let go over a box.", mood: "neutral", gesture: "point" });
  };
  useEffect(() => {
    if (!auto || played.current) return;
    const el = host.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => {
        if (es[0].isIntersecting && !played.current) {
          played.current = true;
          try {
            if (sessionStorage.getItem("nm-demo-drag") === "1") return;
            sessionStorage.setItem("nm-demo-drag", "1");
          } catch {}
          setTimeout(start, 900);
        }
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);
  return (
    <div ref={host} className="pointer-events-none absolute inset-0 z-20">
      <button type="button" onClick={start} className="pointer-events-auto absolute right-0 top-0 flex items-center gap-1.5 rounded-full border border-line bg-tray px-3 py-1.5 text-[12.5px] font-semibold text-muted transition-colors hover:border-ink hover:text-ink">
        <span aria-hidden>✋</span> {label}
      </button>
      <AnimatePresence>
        {path && run > 0 && (
          <motion.div
            key={run}
            className="absolute left-0 top-0"
            initial={{ x: path.x0, y: path.y0, opacity: 0, scale: 1 }}
            animate={{ x: [path.x0, path.x0, path.x1, path.x1], y: [path.y0, path.y0 - 6, path.y1, path.y1], opacity: [0, 1, 1, 0], scale: [1, 0.9, 0.9, 1] }}
            transition={{ duration: 2.6, times: [0, 0.2, 0.75, 1], ease: [0.45, 0, 0.2, 1] }}
            onAnimationComplete={() => setPath(null)}
          >
            <svg width="44" height="50" viewBox="0 0 44 50" className="-translate-x-2 -translate-y-1 drop-shadow-[0_8px_10px_rgba(36,22,15,.25)]" aria-hidden>
              <path d="M14 22V8a4 4 0 018 0v12-4a4 4 0 018 0v6-2a4 4 0 018 0v12c0 9-6 16-15 16h-2c-6 0-10-3-13-8l-5-9a4 4 0 017-4l4 5z" fill="#fffaf1" stroke="#24160f" strokeWidth="2.2" strokeLinejoin="round" />
            </svg>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
