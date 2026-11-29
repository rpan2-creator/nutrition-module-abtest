"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { FOODS, Food } from "@/content/foods";
import { MACRO, Macro } from "@/content/kcs";
import { track } from "@/lib/track";
import { RoleChip } from "./kit";

/* Pieces for the restructured module (four parts + "take it with you"). */

/* ───────── Sources line ───────── */

export function Sources({ items }: { items: { t: string; who: string; href: string }[] }) {
  return (
    <p className="mt-4 text-[13px] leading-relaxed text-ink/70">
      {items.length > 1 ? "Sources: " : "Source: "}
      {items.map((s, i) => (
        <span key={s.href}>
          {i > 0 && "; "}
          <a href={s.href} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
            {s.t}
          </a>{" "}
          ({s.who})
        </span>
      ))}
    </p>
  );
}

export const SRC = {
  carbs: { t: "Carbohydrates", who: "MedlinePlus", href: "https://medlineplus.gov/carbohydrates.html" },
  protein: { t: "Protein in diet", who: "MedlinePlus", href: "https://medlineplus.gov/ency/article/002467.htm" },
  fats: { t: "Dietary Fats", who: "MedlinePlus", href: "https://medlineplus.gov/dietaryfats.html" },
  fiber: { t: "Fiber", who: "MedlinePlus", href: "https://medlineplus.gov/ency/article/002470.htm" },
  portions: { t: "Food Portions: Choosing Just Enough for You", who: "National Institute of Diabetes and Digestive and Kidney Diseases", href: "https://www.niddk.nih.gov/health-information/weight-management/just-enough-food-portions" },
  weight: { t: "Steps for Losing Weight", who: "Centers for Disease Control and Prevention", href: "https://www.cdc.gov/healthy-weight-growth/losing-weight/index.html" },
  breakfast: { t: "Power Up with Breakfast", who: "Academy of Nutrition and Dietetics", href: "https://www.eatright.org/food/planning/meals-and-snacks/power-up-with-breakfast" },
  timing: { t: "Timing Your Pre- and Post-Workout Nutrition", who: "Academy of Nutrition and Dietetics", href: "https://www.eatright.org/fitness/sports-and-performance/fueling-your-workout/timing-your-pre-and-post-workout-nutrition" },
  labelProtein: { t: "Food Labeling: Nutrient Content Claims (“high” = 20% or more of the Daily Value)", who: "U.S. Food and Drug Administration, 21 CFR 101.54", href: "https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-101/subpart-D/section-101.54" },
  fdc: { t: "FoodData Central", who: "U.S. Department of Agriculture", href: "https://fdc.nal.usda.gov/" },
  plate: { t: "Healthy Eating Plate", who: "The Nutrition Source, Harvard T.H. Chan School of Public Health", href: "https://nutritionsource.hsph.harvard.edu/healthy-eating-plate/" },
};

/* ───────── Part 1: four buckets ───────── */

const BUCKETS: { role: Macro; foods: Food[] }[] = [
  { role: "carb", foods: [FOODS.rice, FOODS.pasta, FOODS.bread, FOODS.banana, FOODS.potato, FOODS.oatmeal] },
  { role: "protein", foods: [FOODS.chicken, FOODS.egg, FOODS.salmon, FOODS.tofu, FOODS.greek, FOODS.beans] },
  { role: "fat", foods: [FOODS.oil, FOODS.avocado, FOODS.pb, FOODS.salmon, FOODS.egg, FOODS.tofu] },
  { role: "fiber", foods: [FOODS.broccoli, FOODS.spinach, FOODS.carrot, FOODS.raspberries, FOODS.apple, FOODS.beans] },
];

const BUCKET_LINE: Record<Macro, string> = {
  carb: "Your body's main quick fuel.",
  protein: "Builds and repairs tissue; helps meals keep you full.",
  fat: "Concentrated energy; helps absorb some vitamins.",
  fiber: "The part of plants you don't fully digest; helps digestion and fullness.",
};

/**
 * Slide bucket: the same wooden basket as the "Pack the buckets" activity, so learners
 * see one kind of bucket throughout. About six foods heap over the rim; hovering or
 * tapping a food names it on a fixed line under the basket. The middle hoop takes the
 * role colour once the bucket is named.
 */
function Bucket({ role, foods, open, onOpen, onSee }: { role: Macro; foods: Food[]; open: boolean; onOpen: () => void; onSee: (f: Food) => void }) {
  const [hover, setHover] = useState<Food | null>(null);
  const see = (f: Food) => {
    setHover(f);
    onSee(f);
  };
  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative w-full max-w-[220px]" style={{ aspectRatio: "200 / 190" }} onMouseLeave={() => setHover(null)}>
        <BigPail layer="back" color={WOOD.hoop} hot={false} />
        {/* the heap: first foods at the bottom, sunk a little below the rim */}
        <div className="absolute inset-x-[7%] bottom-[46%] z-10 flex flex-wrap-reverse content-start justify-center">
          {foods.map((f, i) => (
            <button
              type="button"
              key={f.id + i}
              aria-label={f.name}
              onMouseEnter={() => see(f)}
              onFocus={() => see(f)}
              onClick={() => see(f)}
              className="group relative -mx-[1.5%] -mb-[7%] w-[33%] cursor-help rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ink"
              style={{ zIndex: foods.length - i }}
            >
              <img
                src={f.img}
                alt=""
                className={`illus aspect-square w-full object-contain drop-shadow-sm transition-transform duration-200 ease-out group-hover:-translate-y-1.5 group-hover:scale-110 ${hover?.id === f.id ? "-translate-y-1.5 scale-110" : ""}`}
                style={{ rotate: `${((i * 37) % 24) - 12}deg` }}
              />
            </button>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-0 z-20">
          <BigPail layer="front" color={open ? MACRO[role].color : WOOD.hoop} hot={false} />
        </div>
        {/* label on the middle hoop */}
        <div className="pointer-events-none absolute inset-x-0 top-[68%] z-30 flex justify-center">
          {open ? (
            <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 16 }}>
              <RoleChip role={role} />
            </motion.span>
          ) : (
            <span className="grid h-9 w-9 place-items-center rounded-full border-2 border-ink bg-porcelain font-display text-[18px] font-bold">?</span>
          )}
        </div>
      </div>
      {/* name of the food under the pointer, always in the same place */}
      <p className="mt-1 h-6 text-[13px] font-semibold" aria-live="polite">
        {hover ? hover.name : <span className="font-normal text-muted">Hover over a food</span>}
      </p>
      {open ? null : (
        <button
          type="button"
          onClick={onOpen}
          aria-label="Show this bucket's name"
          className="mt-1 min-h-10 rounded-full border-2 border-ink bg-porcelain px-4 py-1.5 text-[13px] font-semibold transition-[background-color,color,transform] duration-150 hover:bg-ink hover:text-porcelain active:scale-95"
        >
          <span className="whitespace-nowrap">Show name</span>
        </button>
      )}
      <p className={`max-w-[26ch] text-[13.5px] leading-snug tracking-[-0.01em] ${open ? "mt-2 text-[#5a4646]" : "mt-1.5 text-muted"}`}>{open ? BUCKET_LINE[role] : "What do these foods have in common?"}</p>
    </div>
  );
}

/** Slide visual: four buckets full of foods. Hover or tap a food to see its name; tap the button to see the bucket's name. Calls done once all four are named. */
export function FourBuckets({ onDone }: { onDone?: () => void }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const seen = useRef(new Set<string>());
  const n = Object.values(open).filter(Boolean).length;
  useEffect(() => {
    if (n >= 4) onDone?.();
  }, [n, onDone]);
  return (
    <div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">
        {BUCKETS.map((b) => (
          <Bucket
            key={b.role}
            role={b.role}
            foods={b.foods}
            open={!!open[b.role]}
            onSee={(f) => {
              const k = `${b.role}-${f.id}`;
              if (seen.current.has(k)) return;
              seen.current.add(k);
              track({ phase: "learn", screen: "p1-buckets", event_type: "hover", item_id: `food-${k}` });
            }}
            onOpen={() => {
              if (open[b.role]) return;
              setOpen((o) => ({ ...o, [b.role]: true }));
              track({ phase: "learn", screen: "p1-buckets", event_type: "reveal", item_id: `bucket-${b.role}` });
            }}
          />
        ))}
      </div>
      <p className="mt-5 text-[13px] text-muted">Hover over or tap a food to see what it is. When you have a guess, show the bucket&apos;s name ({n} of 4 named).</p>
    </div>
  );
}

/** Slide visual: foods that sit in several buckets. */
export function MultiRoleList() {
  const rows: { f: Food; roles: Macro[] }[] = [
    { f: FOODS.beans, roles: ["carb", "protein", "fiber"] },
    { f: FOODS.milk, roles: ["carb", "protein"] },
    { f: FOODS.salmon, roles: ["protein", "fat"] },
    { f: FOODS.pb, roles: ["protein", "fat"] },
  ];
  return (
    <div className="grid w-full gap-2.5">
      {rows.map((r) => (
        <div key={r.f.id} className="flex items-center gap-3 rounded-2xl bg-cream-2 p-2.5">
          <img src={r.f.img} alt="" className="illus h-12 w-12" />
          <span className="min-w-28 text-[14px] font-semibold">{r.f.name}</span>
          <span className="flex flex-wrap gap-1.5">
            {r.roles.map((x) => (
              <RoleChip key={x} role={x} size="sm" />
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Slide visual: pairs from the same bucket that differ a lot. */
/** Slide visual: contrasting pairs from the same bucket. Guess which has more, then the numbers show. */
export function SameBucketPairs() {
  const pairs = [
    { a: FOODS.oatmeal, b: FOODS.soda, bucket: "Carbohydrate bucket", stat: "fiber" as const, unit: "g fiber", line: "Both are carbohydrate. Oatmeal also brings fiber and some protein; all of the soda's is added sugar." },
    { a: FOODS.greek, b: FOODS.regular, bucket: "Protein bucket", stat: "protein" as const, unit: "g protein", line: "Greek yogurt is strained, so it has about twice the protein of regular yogurt." },
    { a: FOODS.milk, b: FOODS.almondmilk, bucket: "Protein bucket", stat: "protein" as const, unit: "g protein", line: "Dairy milk is a real protein source; unsweetened almond milk is mostly water." },
  ];
  const [picked, setPicked] = useState<Record<string, string>>({});
  return (
    <div className="grid w-full gap-3">
      {pairs.map((p) => {
        const pick = picked[p.a.id];
        const winner = p.a[p.stat] >= p.b[p.stat] ? p.a.id : p.b.id;
        return (
          <div key={p.a.id} className="rounded-2xl bg-cream-2 p-3">
            <p className="text-[11.5px] font-semibold text-muted">
              {p.bucket} · {pick ? "per " + p.a.portion : `Which has more ${p.stat}? Tap one.`}
            </p>
            <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-stretch gap-2">
              {[p.a, p.b].map((f, i) => {
                const on = pick === f.id;
                const best = pick && f.id === winner;
                return (
                  <Fragment key={f.id}>
                    {i === 1 && <span className="self-center text-[12px] font-semibold text-muted">vs</span>}
                    <button
                      type="button"
                      disabled={!!pick}
                      onClick={() => {
                        setPicked((s) => ({ ...s, [p.a.id]: f.id }));
                        track({ phase: "learn", screen: "p1-pairs", event_type: "answer", item_id: `pair-${p.a.id}`, kc: "product_diff", response: f.id, correct: f.id === winner });
                      }}
                      className={`flex items-center gap-2 rounded-xl border bg-porcelain px-2 py-1.5 text-left transition-[border-color,transform] duration-150 active:scale-[0.98] ${
                        best ? "border-ink" : on ? "border-red" : "border-transparent hover:border-ink/40"
                      } disabled:cursor-default`}
                    >
                      <img src={f.img} alt="" className="illus h-10 w-10 shrink-0" />
                      <span className="min-w-0 leading-tight">
                        <span className="block text-[12.5px] font-semibold">{shortName(f)}</span>
                        <span className={`block text-[12px] tabular-nums ${pick ? "text-ink" : "text-transparent"}`} aria-hidden={!pick}>
                          {f[p.stat]} {p.unit}
                        </span>
                      </span>
                    </button>
                  </Fragment>
                );
              })}
            </div>
            {pick && (
              <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-[13px] leading-snug">
                <strong>{pick === winner ? "Right. " : "Not this time. "}</strong>
                {p.line}
              </motion.p>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* Try: pack the buckets */
const PACK: { f: Food; roles: Macro[]; why: string }[] = [
  { f: FOODS.quinoa, roles: ["carb", "protein", "fiber"], why: "Quinoa is a grain that also brings protein and fiber." },
  { f: FOODS.cheese, roles: ["protein", "fat"], why: "Cheese brings protein and fat, almost no carbohydrate." },
  { f: FOODS.sweetpotato, roles: ["carb", "fiber"], why: "A starchy vegetable: carbohydrate with fiber." },
  { f: FOODS.almonds, roles: ["fat", "protein", "fiber"], why: "Nuts are mostly fat, with some protein and fiber." },
  { f: FOODS.edamame, roles: ["protein", "fiber", "carb"], why: "Soybeans: protein and fiber, plus some carbohydrate." },
  { f: FOODS.tortilla, roles: ["carb", "fiber"], why: "Corn tortillas are mostly carbohydrate, with a little fiber." },
  { f: FOODS.chicken, roles: ["protein"], why: "Chicken breast is almost all protein: one bucket is enough." },
  { f: FOODS.avocado, roles: ["fat", "fiber"], why: "Avocado is mostly fat, and it also brings a lot of fiber." },
];
const ALL: Macro[] = ["carb", "protein", "fat", "fiber"];

const shortName = (f: Food) => f.name.replace(/, (cooked|shelled|baked)$/, "");

/** Bushel-basket geometry in a 200 x 190 box: rim at y=RIM, base at y=FLOOR. */
const RIM = 96;
const FLOOR = 184;
/** Left edge of the basket at height y: it narrows toward the base with a slight belly. */
const sideX = (y: number) => {
  const t = (y - RIM) / (FLOOR - RIM);
  return 10 + 22 * t * t + 4 * t;
};
const BASKET = (() => {
  const ys = Array.from({ length: 9 }, (_, i) => RIM + ((FLOOR - RIM) * i) / 8);
  const left = ys.map((y) => `${sideX(y).toFixed(1)} ${y.toFixed(1)}`);
  const right = [...ys].reverse().map((y) => `${(200 - sideX(y)).toFixed(1)} ${y.toFixed(1)}`);
  return `M${left.join(" L")} Q 100 ${FLOOR + 6} ${right[0]} L${right.join(" L")} Z`;
})();
/** Vertical staves, each running from the rim to the base. */
const STAVES = Array.from({ length: 9 }, (_, i) => {
  const k = (i + 1) / 10;
  const top = sideX(RIM) + (200 - 2 * sideX(RIM)) * k;
  const bot = sideX(FLOOR) + (200 - 2 * sideX(FLOOR)) * k;
  return { top, bot };
});
/** Wooden hoops around the basket (rim, middle, base), with rivets. */
const HOOPS = [
  { y: RIM, h: 11, role: false },
  { y: RIM + 46, h: 10, role: true },
  { y: FLOOR - 9, h: 9, role: false },
];
const WOOD = { face: "#d39a62", stave: "#a86d3a", hoop: "#b97c45", line: "#6e4220", inside: "#5a3414", rivet: "#5a3414" };

/**
 * A big bucket drawn as a wooden bushel basket at a market stall. Two layers so
 * the foods sit between them: "back" (the dark inside) behind the
 * foods and "front" (staves and hoops) in front, so foods heap over the rim.
 * The middle hoop is painted in the role colour; the name is HTML on top (SVG text would stretch).
 */
function BigPail({ hot, color, layer }: { color: string; hot: boolean; layer: "back" | "front" }) {
  const svg = "pointer-events-none absolute inset-0 h-full w-full";
  if (layer === "back") {
    return (
      <svg viewBox="0 0 200 190" preserveAspectRatio="none" className={svg} aria-hidden>
        <ellipse cx="100" cy={RIM} rx="88" ry="9" fill={WOOD.inside} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 200 190" preserveAspectRatio="none" className={svg} aria-hidden>
      {hot && <path d={BASKET} fill="none" stroke={color} strokeWidth="12" opacity=".5" strokeLinejoin="round" />}
      <path d={BASKET} fill={WOOD.face} />
      {STAVES.map((st, i) => (
        <path key={i} d={`M${st.top} ${RIM} Q ${(st.top + st.bot) / 2 + (st.top < 100 ? -2 : 2)} ${(RIM + FLOOR) / 2}, ${st.bot} ${FLOOR}`} fill="none" stroke={WOOD.stave} strokeWidth="2" opacity=".85" />
      ))}
      {/* soft shading on the sides */}
      <path d={BASKET} fill="none" stroke={WOOD.stave} strokeWidth="10" opacity=".25" />
      {HOOPS.map((h) => {
        const l = sideX(h.y + h.h / 2) - 3;
        const w = 200 - 2 * l;
        return (
          <g key={h.y}>
            <rect x={l} y={h.y - h.h / 2} width={w} height={h.h} rx={h.h / 2} fill={h.role ? color : WOOD.hoop} stroke={WOOD.line} strokeWidth="1.8" />
            {Array.from({ length: 9 }, (_, k) => (
              <circle key={k} cx={l + (w * (k + 0.5)) / 9} cy={h.y} r="1.8" fill={WOOD.rivet} opacity=".8" />
            ))}
          </g>
        );
      })}
      <path d={BASKET} fill="none" stroke={WOOD.line} strokeWidth={hot ? 3.5 : 2} strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Drag each food into every bucket it belongs in (a food can go in several:
 * dropping puts a copy in the bucket and the food stays on the shelf). Tapping
 * also works: tap a food, then a bucket. Tap a food inside a bucket to take it out.
 * Logging is unchanged: one answer per food (item_id pack-<food>), then a summary.
 */
export const PACK_ITEMS = () => PACK;
export function PackBuckets({ onDone, task }: { onDone?: () => void; task?: { locked: boolean; revealed: boolean; set: (a: Record<string, Macro[]> | null, ready: boolean) => void } }) {
  const [picks, setPicks] = useState<Record<string, Macro[]>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [hot, setHot] = useState<Macro | null>(null);
  /** The food being dragged and where the pointer is (a picture follows it; the shelf card stays put). */
  const [ghost, setGhost] = useState<{ id: string; x: number; y: number } | null>(null);
  const press = useRef<{ id: string; x: number; y: number; dragging: boolean } | null>(null);
  const [checkedOwn, setChecked] = useState(false);
  const checked = task ? task.revealed : checkedOwn;
  const frozen = task ? task.locked : checkedOwn;
  const shownAt = useRef(performance.now());
  const bucketRefs = useRef<Partial<Record<Macro, HTMLDivElement | null>>>({});

  const placed = PACK.filter((p) => (picks[p.f.id] ?? []).length > 0).length;
  const allPicked = placed === PACK.length;
  const isRight = (p: (typeof PACK)[number]) => {
    const m = picks[p.f.id] ?? [];
    return p.roles.length === m.length && p.roles.every((r) => m.includes(r));
  };
  const right = PACK.filter(isRight).length;
  const taskSet = task?.set;
  useEffect(() => {
    if (taskSet) taskSet(picks, PACK.every((p) => (picks[p.f.id] ?? []).length > 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picks]);

  /** Every placement and removal is logged, so the data shows how learners sorted, not only the final result. */
  const moves = useRef(0);
  function logMove(action: "place" | "remove", id: string, r: Macro, via: "drag" | "tap") {
    moves.current++;
    const belongs = PACK.find((p) => p.f.id === id)?.roles.includes(r) ?? false;
    track({
      phase: "learn",
      screen: "p1-pack",
      event_type: "click",
      item_id: `pack-${id}`,
      kc: "multi_roles",
      response: r,
      // for a placement: was this bucket one of the food's roles? (removals: see meta.belongs)
      correct: action === "place" ? belongs : null,
      duration_ms: performance.now() - shownAt.current,
      meta: { action, via, move: moves.current, belongs },
    });
  }
  function add(id: string, r: Macro, via: "drag" | "tap") {
    if (frozen) return;
    if ((picks[id] ?? []).includes(r)) return;
    logMove("place", id, r, via);
    setPicks((p) => {
      const have = p[id] ?? [];
      return have.includes(r) ? p : { ...p, [id]: [...have, r] };
    });
  }
  function remove(id: string, r: Macro) {
    if (frozen) return;
    logMove("remove", id, r, "tap");
    setPicks((p) => ({ ...p, [id]: (p[id] ?? []).filter((x) => x !== r) }));
  }
  function bucketAt(x: number, y: number): Macro | null {
    for (const r of ALL) {
      const el = bucketRefs.current[r];
      if (!el) continue;
      const b = el.getBoundingClientRect();
      if (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom) return r;
    }
    return null;
  }

  function check() {
    setChecked(true);
    setSelected(null);
    for (const p of PACK) {
      track({ phase: "learn", screen: "p1-pack", event_type: "answer", item_id: `pack-${p.f.id}`, kc: "multi_roles", response: picks[p.f.id] ?? [], correct: isRight(p), attempt: 1, duration_ms: performance.now() - shownAt.current, meta: { moves: moves.current } });
    }
    track({ phase: "learn", screen: "p1-pack", event_type: "section_complete", kc: "multi_roles", meta: { right, of: PACK.length } });
    onDone?.();
  }

  return (
    <div className={task ? "" : "rounded-[28px] bg-tray p-5 sm:p-8"}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="max-w-[58ch] text-[15px] leading-relaxed">
          Drag each food into <strong>every</strong> bucket it belongs in. Some foods go in more than one.
          <span className="block text-[13.5px] text-muted">Or tap a food, then tap a bucket. Tap a food inside a bucket to take it out.</span>
        </p>
        <p className="text-[14px] font-semibold tabular-nums text-muted" aria-live="polite">
          {checked ? `${right} of ${PACK.length} exactly right` : `${placed} of ${PACK.length} foods placed`}
        </p>
      </div>

      {/* shelf */}
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PACK.map((p) => {
          const mine = picks[p.f.id] ?? [];
          const sel = selected === p.f.id;
          const ok = isRight(p);
          return (
            <button
              key={p.f.id}
              type="button"
              onPointerDown={(e) => {
                if (frozen) return;
                press.current = { id: p.f.id, x: e.clientX, y: e.clientY, dragging: false };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const pr = press.current;
                if (!pr || pr.id !== p.f.id) return;
                if (!pr.dragging && Math.hypot(e.clientX - pr.x, e.clientY - pr.y) < 8) return;
                pr.dragging = true;
                setGhost({ id: p.f.id, x: e.clientX, y: e.clientY });
                setHot(bucketAt(e.clientX, e.clientY));
              }}
              onPointerUp={(e) => {
                const pr = press.current;
                press.current = null;
                if (!pr || checked) return;
                if (pr.dragging) {
                  const r = bucketAt(e.clientX, e.clientY);
                  if (r) add(p.f.id, r, "drag");
                  setSelected(null);
                } else {
                  setSelected(sel ? null : p.f.id); // a tap selects the food for tap-to-place
                }
                setGhost(null);
                setHot(null);
              }}
              onPointerCancel={() => {
                press.current = null;
                setGhost(null);
                setHot(null);
              }}
              onKeyDown={(e) => {
                if (checked) return;
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelected(sel ? null : p.f.id);
                }
              }}
              aria-pressed={sel}
              aria-label={`${shortName(p.f)}${mine.length ? `, in ${mine.map((r) => MACRO[r].label).join(", ")}` : ""}`}
              className={`relative flex touch-none select-none items-center gap-2 rounded-2xl border-2 bg-porcelain px-2.5 py-2 text-left ${ghost?.id === p.f.id ? "opacity-50" : ""} ${
                checked ? (ok ? "border-ok bg-ok-tint pop" : "border-wrong shake") : sel ? "border-ink bg-cream-2" : mine.length ? "border-ink/30" : "border-line hover:border-ink"
              } ${checked ? "cursor-default" : "cursor-grab"}`}
            >
              <img src={p.f.img} alt="" draggable={false} className="illus pointer-events-none h-10 w-10 shrink-0" />
              <span className="min-w-0 flex-1 text-[13.5px] font-semibold leading-tight">{shortName(p.f)}</span>
              {checked ? (
                <span className={`text-[14px] ${ok ? "text-ink" : "text-red"}`}>{ok ? "✓" : "✗"}</span>
              ) : (
                <span className="flex flex-col gap-0.5" aria-hidden>
                  {mine.map((r) => (
                    <span key={r} className="block h-2 w-2 rounded-full" style={{ background: MACRO[r].color }} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {/* reserved line, so the buckets never jump */}
      <p className="mt-2 min-h-[20px] text-[13.5px] font-semibold" role="status">
        {selected && !checked ? `Now tap a bucket for ${shortName(PACK.find((p) => p.f.id === selected)!.f).toLowerCase()}.` : ""}
      </p>
      {ghost && (
        <img
          src={PACK.find((p) => p.f.id === ghost.id)!.f.img}
          alt=""
          className="illus pointer-events-none fixed z-[60] h-16 w-16 -translate-x-1/2 -translate-y-1/2 drop-shadow-lg"
          style={{ left: ghost.x, top: ghost.y }}
        />
      )}

      {/* buckets */}
      <div className="mt-3 grid select-none grid-cols-4 gap-x-2 sm:mt-4 sm:gap-x-4">
        {ALL.map((r) => {
          const inside = PACK.filter((p) => (picks[p.f.id] ?? []).includes(r) || (checked && p.roles.includes(r)));
          return (
            <div key={r} className="flex flex-col items-center">
              <div
                ref={(el) => {
                  bucketRefs.current[r] = el;
                }}
                role="button"
                tabIndex={checked ? -1 : 0}
                aria-label={`${MACRO[r].label} bucket${selected ? `: drop ${shortName(PACK.find((p) => p.f.id === selected)!.f)} here` : ""}`}
                onClick={() => {
                  if (selected) {
                    add(selected, r, "tap");
                    setSelected(null);
                  }
                }}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === " ") && selected) {
                    e.preventDefault();
                    add(selected, r, "tap");
                    setSelected(null);
                  }
                }}
                className={`relative h-36 w-full max-w-[190px] sm:h-52 ${selected && !checked ? "cursor-pointer" : ""}`}
              >
                <BigPail color={MACRO[r].color} hot={hot === r} layer="back" />
                {selected && !checked && <span className="pointer-events-none absolute inset-x-[2%] bottom-[2%] top-[-2%] rounded-[18px] border-2 border-dashed border-ink/40" aria-hidden />}
                <div className="absolute -inset-x-[2%] bottom-[54.5%] top-[0%] flex flex-wrap content-end justify-center gap-0 sm:inset-x-[12%] sm:gap-1">
                  {inside.map((p) => {
                    const picked = (picks[p.f.id] ?? []).includes(r);
                    const should = p.roles.includes(r);
                    const state = !checked ? "in" : picked && should ? "hit" : picked ? "wrong" : "missed";
                    return (
                      <motion.button
                        key={p.f.id}
                        type="button"
                        initial={{ scale: 0.4, opacity: 0 }}
                        animate={{ scale: 1, opacity: state === "missed" ? 0.45 : 1 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          // While a shelf food is picked, a tap anywhere on the bucket (foods in it too) places that food;
                          // only with nothing picked does a tap take this food out.
                          if (selected) {
                            add(selected, r, "tap");
                            setSelected(null);
                          } else {
                            remove(p.f.id, r);
                          }
                        }}
                        disabled={checked}
                        title={checked ? (state === "missed" ? `Missed: ${shortName(p.f)}` : state === "wrong" ? `Not here: ${shortName(p.f)}` : shortName(p.f)) : selected ? undefined : `Take ${shortName(p.f)} out`}
                        aria-label={checked ? `${shortName(p.f)}, ${state === "hit" ? "correct" : state === "wrong" ? "does not belong here" : "missed"}` : selected ? `${shortName(p.f)} in ${MACRO[r].label}. Put ${shortName(PACK.find((q) => q.f.id === selected)!.f)} here` : `Take ${shortName(p.f)} out of ${MACRO[r].label}`}
                        className={`relative -my-0.5 rounded-full sm:-my-1.5 ${state === "missed" ? "outline-dashed outline-2 outline-offset-1 outline-ink" : ""}`}
                      >
                        <img src={p.f.img} alt="" draggable={false} className={`illus ${inside.length > 4 ? "h-[21px] w-[21px] sm:h-8 sm:w-8" : "h-[26px] w-[26px] sm:h-10 sm:w-10"}`} />
                        {state === "wrong" && <span className="absolute inset-0 grid place-items-center text-[20px] font-bold text-red sm:text-[26px]">✕</span>}
                        {state === "hit" && <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-ink text-[10px] text-porcelain">✓</span>}
                      </motion.button>
                    );
                  })}
                </div>
                <BigPail color={MACRO[r].color} hot={hot === r} layer="front" />
                {/* the bucket's name as a small coloured chip on the basket (same look as the answer chips below) */}
                <span
                  className="pointer-events-none absolute left-1/2 top-[63%] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-1 py-0.5 text-[8.5px] font-bold leading-none text-white shadow-[0_1px_2px_rgba(0,0,0,.25)] sm:px-3 sm:py-1 sm:text-[14px]"
                  style={{ background: MACRO[r].color }}
                  aria-hidden
                >
                  {MACRO[r].label}
                </span>
              </div>
              <p className="sr-only">{MACRO[r].label}</p>
            </div>
          );
        })}
      </div>

      {checked && (
        <div className="mt-6 rounded-2xl bg-cream-2 p-4" role="status">
          <p className="text-[13px] text-muted">
            In the buckets: ✓ right · <span className="text-red">✕</span> doesn&rsquo;t belong there · faded with a dashed ring = a bucket you missed.
          </p>
          <ul className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {PACK.map((p) => {
              const ok = isRight(p);
              return (
                <li key={p.f.id} className="flex items-start gap-2">
                  <img src={p.f.img} alt="" className="illus h-8 w-8 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className={`text-[14px] font-semibold ${ok ? "text-ink" : "text-red"}`}>
                        <span aria-label={ok ? "exactly right:" : "not exactly right:"}>{ok ? "✓" : "✗"}</span> {shortName(p.f)}
                      </span>
                      <span className="w-1" aria-hidden />
                      {p.roles.map((r) => (
                        <RoleChip key={r} role={r} size="sm" />
                      ))}
                    </div>
                    <p className="mt-0.5 text-[13px] leading-snug text-muted">{p.why}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {!checked && !task && (
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            onClick={check}
            disabled={!allPicked}
            className="rounded-full bg-ink px-6 py-3 text-[15px] font-semibold text-porcelain hover:bg-red disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
          >
            Check my buckets
          </button>
          {!allPicked && <p className="text-[13px] text-muted">Put every food in at least one bucket first.</p>}
        </div>
      )}
    </div>
  );
}

/* ───────── Part 2: energy use ───────── */

const PARTS = [
  { t: "Basal metabolism", b: "Energy to keep you alive at rest: breathing, heartbeat, brain, staying warm. The biggest part for most people.", e: "Even while you sleep." },
  { t: "Activities of daily living", b: "Everyday movement that isn't a workout.", e: "Walking to class, stairs, carrying a backpack." },
  { t: "Purposeful exercise", b: "Activity you plan to do. Often a smaller part than students expect.", e: "Soccer practice, the gym, a run." },
];

/** Small line icons for the three parts (rest, everyday movement, exercise). */
function PartIcon({ i }: { i: number }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden>
      {i === 0 && (
        <>
          {/* moon: energy used at rest, even asleep */}
          <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" {...common} />
          <path d="M15 4h3l-3 3h3" {...common} strokeWidth={1.5} />
        </>
      )}
      {i === 1 && (
        <>
          {/* stairs: everyday movement */}
          <path d="M3 20h5v-4h4v-4h4V8h5" {...common} />
          <circle cx="17.5" cy="4" r="1.6" {...common} />
        </>
      )}
      {i === 2 && (
        <>
          {/* dumbbell: planned exercise */}
          <path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" {...common} />
        </>
      )}
    </svg>
  );
}

/** Rough share of a typical day's energy for each part, drawn as a bar (biggest = basal). */
const PART_SHARE = [0.65, 0.25, 0.1];
/** One colour per part (rest = night blue, everyday movement = green, exercise = warm orange), plus a light tint of it. */
const PART_COLOR = ["#34437f", "#2c6a4c", "#b4430f"];
const partTint = (c: string, pct = 13) => `color-mix(in srgb, ${c} ${pct}%, #ffffff)`;

export function ThreeParts({ onDone }: { onDone?: () => void }) {
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const n = Object.values(open).filter(Boolean).length;
  useEffect(() => {
    if (n >= 3) onDone?.();
  }, [n, onDone]);
  return (
    <div className="grid w-full gap-2.5">
      {PARTS.map((p, i) => {
        const on = !!open[i];
        const c = PART_COLOR[i];
        return (
          <button
            key={p.t}
            onClick={() => {
              setOpen((o) => ({ ...o, [i]: !o[i] }));
              track({ phase: "learn", screen: "p2-parts", event_type: "reveal", item_id: `part-${i + 1}` });
            }}
            aria-expanded={on}
            className={`group flex items-start gap-3.5 rounded-2xl border-2 p-3.5 text-left transition-all duration-200 sm:p-4 ${on ? "" : "hover:-translate-y-0.5 hover:shadow-sm"}`}
            style={{ background: on ? partTint(c) : "#ffffff", borderColor: on ? "transparent" : partTint(c, 28) }}
          >
            {/* icon tile in the part's colour */}
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-colors" style={on ? { background: c, color: "#ffffff" } : { background: partTint(c), color: c }}>
              <PartIcon i={i} />
            </span>
            <span className="min-w-0 flex-1 pt-0.5">
              <span className="flex items-center justify-between gap-3">
                <span className="text-[16px] font-semibold leading-snug" style={on ? { color: c } : undefined}>
                  {p.t}
                </span>
                <span
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 text-[16px] font-bold leading-none transition-colors"
                  style={on ? { background: c, borderColor: c, color: "#ffffff" } : { borderColor: c, color: c }}
                  aria-hidden
                >
                  {on ? "\u2013" : "+"}
                </span>
              </span>
              {on && (
                <motion.span initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="block">
                  <span className="mt-1.5 block text-[14.5px] leading-relaxed">{p.b}</span>
                  <span className="mt-1 block text-[13.5px] italic text-[#4a3d3d]">e.g. {p.e}</span>
                  <span className="mt-3 block" aria-label={i === 0 ? "The biggest share of your day's energy" : i === 1 ? "A middle share of your day's energy" : "The smallest share of your day's energy"}>
                    <span className="block text-[12px] text-[#4a3d3d]" aria-hidden>
                      How much of your day&rsquo;s energy: <strong className="font-semibold">{i === 0 ? "the most" : i === 1 ? "some" : "a little"}</strong>
                    </span>
                    <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-white/80" aria-hidden>
                      <motion.span className="block h-full rounded-full" style={{ background: c }} initial={{ width: 0 }} animate={{ width: `${PART_SHARE[i] * 100}%` }} transition={{ duration: 0.5, ease: "easeOut" }} />
                    </span>
                  </span>
                </motion.span>
              )}
            </span>
          </button>
        );
      })}
      <p className="mt-1 flex items-center gap-2.5 rounded-2xl border-2 border-dashed border-line px-4 py-2.5 text-[13.5px] text-[#5a4646]">
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-cream-2 text-[13px] font-bold text-ink" aria-hidden>
          +
        </span>
        Digesting food uses a little energy too.
      </p>
    </div>
  );
}

/** Small line icons for the two example days: a book (class day) and a mountain (hike). */
export function NeedsCheck({ onDone }: { onDone?: () => void }) {
  const [pick, setPick] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const shownAt = useRef(performance.now());
  const right = pick.length === 2 && pick.includes(1) && pick.includes(2);
  return (
    <div className="w-full">
      <div className="grid grid-cols-2 gap-3">
        {[
          { d: "Tuesday", l: ["Classes most of the day", "Lots of sitting", "Short walk home"] },
          { d: "Saturday", l: ["Long hike with friends", "On your feet for hours", "Much more movement"] },
        ].map((x) => (
          <div key={x.d} className="min-w-0 rounded-2xl border-2 border-line bg-tray p-3.5 sm:p-4">
            <p className="font-display text-[18px] font-bold leading-none sm:text-[19px]">{x.d}</p>
            <ul className="mt-3 grid gap-1.5 text-[14px] leading-snug text-ink sm:text-[14.5px]">
              {x.l.map((y) => (
                <li key={y} className="flex items-start gap-2">
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-ink/45" aria-hidden />
                  {y}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[14px] font-semibold">Which parts change between these two days? Pick any.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {PARTS.map((p, i) => (
          <button
            key={p.t}
            disabled={done}
            onClick={() => setPick((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]))}
            aria-pressed={pick.includes(i)}
            className={`rounded-full border-2 px-3.5 py-1.5 text-[14px] font-medium ${pick.includes(i) ? "border-ink bg-ink text-porcelain" : "border-ink/20 hover:border-ink"}`}
          >
            {done && (i === 1 || i === 2) ? "✓ " : ""}
            {p.t}
          </button>
        ))}
      </div>
      {!done ? (
        <button
          disabled={!pick.length}
          onClick={() => {
            setDone(true);
            track({ phase: "learn", screen: "p2-needs", event_type: "answer", item_id: "p2-needs", kc: "energy_use", response: pick.map((i) => PARTS[i].t), correct: right, attempt: 1, duration_ms: performance.now() - shownAt.current });
            onDone?.();
          }}
          className="mt-3 rounded-full bg-ink px-5 py-2 text-[14px] font-semibold text-porcelain disabled:bg-line disabled:text-muted"
        >
          Check
        </button>
      ) : (
        <p className="mt-3 text-[14.5px] leading-relaxed">
          <strong>{right ? "Right." : "Not quite."}</strong> Your basal metabolism stays about the same. Daily movement and exercise change, so needs differ from day to day and from
          person to person.
        </p>
      )}
    </div>
  );
}

/* ───────── Part 4: timing ───────── */

const HOURS = [8, 12, 16, 20];
const pos = (h: number) => ((h - 7) / (22.5 - 7)) * 100;

/** A day on a timeline: meals, classes, practice, and the long gap. */
export function DayTimeline({
  meals = [
    { t: "Breakfast", h: 8 },
    { t: "Lunch", h: 12.5 },
    { t: "Dinner", h: 19.5 },
  ],
  gap = { from: 12.5, to: 19.5, label: "7-hour gap with no food" },
  slots,
  onSlot,
  picked,
  answer,
  caption,
}: {
  caption?: string;
  meals?: { t: string; h: number }[];
  gap?: { from: number; to: number; label: string } | null;
  slots?: { t: string; h: number }[];
  onSlot?: (t: string) => void;
  picked?: string | null;
  answer?: string;
}) {
  return (
    <div className="w-full select-none">
      {caption && <p className="mb-2 text-[13.5px] font-semibold">{caption}</p>}
      <div className="relative h-44">
        {/* bands */}
        <div className="absolute top-[58%] h-6 rounded-md bg-cream-2 text-[11px] leading-6 text-muted" style={{ left: `${pos(9)}%`, width: `${pos(16) - pos(9)}%` }}>
          <span className="pl-2">Classes</span>
        </div>
        <div className="absolute top-[58%] h-6 rounded-md text-[11px] leading-6 text-white" style={{ left: `${pos(17)}%`, width: `${pos(19) - pos(17)}%`, background: "var(--protein)" }}>
          <span className="pl-2">Practice</span>
        </div>
        {gap && (
          <div className="absolute top-[78%] h-[3px] rounded-full bg-red" style={{ left: `${pos(gap.from)}%`, width: `${pos(gap.to) - pos(gap.from)}%` }}>
            <span className="absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap text-[11.5px] font-semibold text-red">{gap.label}</span>
          </div>
        )}
        {/* axis */}
        <div className="absolute inset-x-0 top-[45%] h-[2px] bg-ink" />
        {HOURS.map((h) => (
          <span key={h} className="absolute top-[47%] -translate-x-1/2 pt-1 text-[11px] text-muted" style={{ left: `${pos(h)}%` }}>
            {h === 12 ? "noon" : h < 12 ? `${h} am` : `${h - 12} pm`}
          </span>
        ))}
        {meals.map((m) => (
          <div key={m.t} className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: `${pos(m.h)}%` }}>
            <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-porcelain">{m.t}</span>
            <span className="h-[52px] w-[2px] bg-ink" />
          </div>
        ))}
        {slots?.map((s) => {
          const on = picked === s.t;
          const isAns = picked && s.t === answer;
          return (
            <button
              key={s.t}
              onClick={() => onSlot?.(s.t)}
              disabled={!!picked}
              className={`absolute top-[22%] -translate-x-1/2 whitespace-nowrap rounded-full border-2 px-2 py-0.5 text-[11.5px] font-semibold ${
                isAns ? "border-ink bg-ink text-porcelain" : on ? "border-red bg-wrong-tint" : "border-ink/30 bg-porcelain text-ink hover:border-ink hover:bg-ink hover:text-porcelain"
              }`}
              style={{ left: `${pos(s.h)}%` }}
            >
              {s.t}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function JamieSnack({ onDone }: { onDone: () => void }) {
  const [pick, setPick] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const shownAt = useRef(performance.now());
  const answer = "3:30 pm";
  // One line per wrong time: what is off about that choice (the reason for 3:30 comes in the next box).
  const hint: Record<string, string> = {
    "10:00 am": "Breakfast at 8 and lunch at 12:30 are only 4½ hours apart.",
    "6:00 pm": "That's in the middle of practice.",
    "9:30 pm": "Dinner at 7:30 already covers the evening.",
  };
  const right = pick === answer;
  const final = !!pick && (right || tries >= 2);
  return (
    <div className="rounded-[28px] bg-tray p-6 sm:p-8">
      <p className="text-[16px] leading-relaxed">
        Jamie&rsquo;s day: breakfast 8:00, lunch 12:30, practice 5:00–7:00, dinner 7:30. Where would a snack help Jamie most? Tap a time.
      </p>
      <div className="mt-4">
        <DayTimeline
          gap={final ? undefined : null}
          slots={[
            { t: "10:00 am", h: 10 },
            { t: "3:30 pm", h: 15.5 },
            { t: "6:00 pm", h: 18 },
            { t: "9:30 pm", h: 21 },
          ]}
          picked={pick}
          answer={final ? answer : undefined}
          onSlot={(t) => {
            const n = tries + 1;
            setPick(t);
            setTries(n);
            track({ phase: "learn", screen: "p4-jamie", event_type: "answer", item_id: "p4-jamie", kc: "meal_timing", response: t, correct: t === answer, attempt: n, duration_ms: performance.now() - shownAt.current });
            if (t === answer || n >= 2) onDone();
          }}
        />
      </div>
      {pick && (
        <div role="status" className={`mt-3 rounded-2xl p-4 text-[15px] leading-relaxed rise ${right ? "bg-ok-tint" : "bg-wrong-tint"}`}>
          <p className="font-semibold">{right ? "That's right: 3:30 pm." : final ? "The best time is 3:30 pm." : "Not quite — try once more."}</p>
          {!right && <p className="mt-1">{hint[pick]}</p>}
          {!final && (
            <button
              onClick={() => {
                setPick(null);
                shownAt.current = performance.now();
              }}
              className="btn-primary mt-3"
            >
              Try again
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function GapAdvice() {
  return (
    <div className="grid w-full gap-3">
      <div className="rounded-2xl bg-cream-2 p-4">
        <p className="text-[13px] font-semibold">Start with</p>
        <ul className="mt-2 grid gap-1.5 text-[14px]">
          {[
            ["Yogurt + raspberries", "/food/yogurt.webp", "/food/raspberries.webp"],
            ["A turkey sandwich", "/food/bread.webp"],
            ["An egg in a tortilla", "/food/egg.webp", "/food/tortilla.webp"],
            ["A granola bar + milk", "/food/granola-bar.webp", "/food/milk.webp"],
          ].map(([t, ...imgs]) => (
            <li key={t} className="flex items-center gap-2">
              <span className="flex w-[52px] shrink-0 -space-x-3">
                {imgs.map((img) => (
                  <img key={img} src={img} alt="" className="illus h-8 w-8" />
                ))}
              </span>
              {t}
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-2xl bg-wrong-tint p-4">
        <p className="text-[13px] font-semibold text-red">Not as a first fix</p>
        <ul className="mt-1 text-[14px] leading-relaxed">
          <li>A huge meal, eaten fast</li>
          <li>Only a soda, candy, or an energy drink</li>
        </ul>
      </div>
    </div>
  );
}

export function WhenYouEat() {
  const rows = [
    { t: "Long gap ahead", b: "Something with staying power: carbohydrate plus protein or fiber.", e: "Apple + Greek yogurt before a 3-hour lab", img: ["/food/apple.webp", "/food/yogurt.webp"] },
    { t: "Practice in 1–3 hours", b: "A snack that's easy to digest: mostly carbohydrate, a little protein. Skip a big, heavy meal right before.", e: "A granola bar + a glass of milk", img: ["/food/granola-bar.webp", "/food/milk.webp"] },
    { t: "After practice", b: "A meal with carbohydrate and protein. Don't skip the next meal to “make up” for anything.", e: "Rice bowl with chicken and vegetables", img: ["/food/rice.webp", "/food/chicken.webp"] },
  ];
  return (
    <div className="grid w-full gap-3">
      {rows.map((r) => (
        <div key={r.t} className="flex gap-3 rounded-2xl bg-cream-2 p-4">
          <div className="flex shrink-0 -space-x-3">
            {r.img.map((s) => (
              <img key={s} src={s} alt="" className="illus h-11 w-11" />
            ))}
          </div>
          <div>
            <p className="text-[15px] font-semibold">{r.t}</p>
            <p className="text-[13.5px] leading-relaxed">{r.b}</p>
            <p className="mt-1 text-[13.5px] leading-snug text-ink/80">For example: {r.e}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function FourQuestions({ items }: { items: { q: string; a: string }[] }) {
  return (
    <ol className="grid w-full gap-2.5">
      {items.map((x, i) => (
        <li key={x.q} className="flex gap-3 rounded-2xl bg-paper p-3.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-red-3 bg-tray font-display text-[15px] font-bold text-red-3">{i + 1}</span>
          <p className="text-[14.5px] leading-relaxed">
            <strong className="text-red-3">{x.q}</strong> {x.a}
          </p>
        </li>
      ))}
    </ol>
  );
}
