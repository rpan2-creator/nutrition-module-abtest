"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { track } from "@/lib/track";
import { PracticeFrame } from "./TaskFrame";
import { F } from "./kit5";
import { EnergyLabel, LABEL_ROWS, MayaBlocks, VitWeek, vitLevels } from "./tasks1";
import { PartnerBoard, PLATES, PORTIONS, Portions } from "./tasks2";

/* ════════════════════════════════════════════════════════════════
   Learn-by-doing practice inside the slides. Same for A and B:
   try → check → fix and check again until it's right.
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

export function LabelPractice({ onDone }: { onDone?: () => void }) {
  return (
    <PracticeFrame<Record<string, number>>
      id="p-label"
      kc="energy_calc"
      prompt="Your turn: give each row of this label its kcal-per-gram tag."
      onDone={onDone}
      grade={(a) => {
        const wrong = LABEL_ROWS.filter((r) => a[r.id] !== r.need);
        return {
          correct: wrong.length === 0,
          headline: wrong.length === 0 ? "≈ 273 kcal — and more than half of it is fat" : `${3 - wrong.length} of 3 rows right`,
          lines: wrong.map((r) => ({ tone: "wrong" as const, text: `${r.label}: check its kcal per gram.` })),
        };
      }}
      why="20 × 4 + 10 × 4 + 17 × 9 = 80 + 40 + 153 ≈ 273 kcal. Only 17 g of fat, but 153 kcal: that's energy density."
    >
      {(api) => <EnergyLabel api={api} />}
    </PracticeFrame>
  );
}

export function MayaPractice({ onDone }: { onDone?: () => void }) {
  return (
    <PracticeFrame<Record<string, number>>
      id="p-maya"
      kc="energy_use"
      prompt="Maya has the same classes on Monday and Tuesday, plus a two-hour soccer practice on Tuesday. Build her Tuesday."
      onDone={onDone}
      grade={(a) => {
        const okEx = (a.exercise ?? 1) >= 3;
        const okBasal = (a.basal ?? 6) === 6;
        const okDaily = Math.abs((a.daily ?? 2) - 2) <= 1;
        return {
          correct: okEx && okBasal && okDaily,
          lines: [
            ...(okEx ? [] : [{ tone: "wrong" as const, text: "What does a two-hour practice add?" }]),
            ...(okBasal ? [] : [{ tone: "wrong" as const, text: "Does breathing, heartbeat and brain energy change because of one practice?" }]),
            ...(okDaily ? [] : [{ tone: "wrong" as const, text: "Same classes and walking — does daily movement really change much?" }]),
          ],
        };
      }}
      why="Only the exercise part grows. Basal metabolism stays about the same every day, and so does everyday movement — so Maya needs more fuel on Tuesday, best as a bigger lunch or a snack before practice."
    >
      {(api) => <MayaBlocks api={api} />}
    </PracticeFrame>
  );
}

export function VitCPractice({ onDone }: { onDone?: () => void }) {
  return (
    <PracticeFrame<Record<string, string>>
      id="p-vitc"
      kc="storage"
      prompt="Sam's plan is one big vitamin C pill on Sunday. Change the week so Sam is covered every day."
      onDone={onDone}
      grade={(a) => {
        const low = vitLevels(a).filter((v) => v < 0.3).length;
        return {
          correct: low <= 1,
          headline: low <= 1 ? "Covered almost every day" : `${low} days running low`,
          lines: low > 1 ? [{ tone: "wrong", text: "On days with nothing, the level drops — vitamin C isn't stored." }] : [],
        };
      }}
      why="Water-soluble vitamins aren't stored, so a regular supply beats one big dose. An orange or some bell pepper most days does it — no pill needed."
    >
      {(api) => <VitWeek api={api} />}
    </PracticeFrame>
  );
}

export function PartnersPractice({ onDone }: { onDone?: () => void }) {
  return (
    <PracticeFrame<Record<string, string>>
      id="p-partners"
      kc="absorption"
      prompt="Each plate has a nutrient your body won't make the most of on its own. Drag the best partner onto each plate."
      onDone={onDone}
      grade={(a) => {
        const right = PLATES.filter((p) => a[p.id] === p.need).length;
        return { correct: right === 3, headline: `${right} of 3 plates paired`, lines: PLATES.filter((p) => a[p.id] !== p.need).map((p) => ({ tone: "wrong" as const, text: `${p.title}: which partner helps ${p.sub}?` })) };
      }}
      why="Vitamin C (bell pepper) helps plant iron; a little fat (olive oil) helps vitamin A; fortified soy milk actually carries calcium — unfortified almond milk doesn't."
    >
      {(api) => <PartnerBoard api={api} />}
    </PracticeFrame>
  );
}

export function PortionsPractice({ onDone }: { onDone?: () => void }) {
  return (
    <PracticeFrame<Record<string, string>>
      id="p-portions"
      kc="portion_estimation"
      prompt="You measured three servings with your hand. Pick the amount each one is closest to."
      onDone={onDone}
      grade={(a) => {
        const right = PORTIONS.filter((p) => a[p.id] === p.correct).length;
        return { correct: right === 3, headline: `${right} of 3 sized right`, lines: PORTIONS.filter((p) => a[p.id] !== p.correct).map((p) => ({ tone: "wrong" as const, text: `${p.n} ${p.unit}: what does one ${p.unit.replace(/s$/, "")} equal?` })) };
      }}
      why="Count the hand units and multiply: 2 fists ≈ 2 cups, 2 palms ≈ 6 oz, 2 thumbs ≈ 2 tbsp."
    >
      {(api) => <Portions api={api} />}
    </PracticeFrame>
  );
}

/* ═══════════════ Water: where it comes from and how to tell ═══════════════ */

const NEEDS = [
  { id: "heat", t: "A hot day", img: "/food/water-bottle.webp", add: 0.5, line: "Heat makes you sweat even sitting still." },
  { id: "practice", t: "A 2-hour practice", img: "/art/jamie-run.webp", add: 0.8, line: "Hard exercise can mean losing a liter or more in sweat." },
  { id: "sweat", t: "You sweat a lot", img: "/food/water.webp", add: 0.4, line: "Some people sweat much more than others in the same workout." },
  { id: "sick", t: "Fever or a stomach bug", img: "/food/tea.webp", add: 0.4, line: "Fever, vomiting and diarrhea all lose fluid." },
] as const;
const WATER_FOODS = [
  { img: F("orange"), t: "Orange", v: 87 },
  { img: F("tomato"), t: "Tomatoes", v: 94 },
  { img: F("yogurt"), t: "Yogurt", v: 85 },
  { img: F("lentil-soup"), t: "Soup", v: 90 },
  { img: F("bread"), t: "Bread", v: 36 },
  { img: F("almonds"), t: "Almonds", v: 4 },
];

export function WaterLesson({ onDone }: { onDone?: () => void }) {
  const [on, setOn] = useState<Record<string, boolean>>({});
  const [flipped, setFlipped] = useState(0);
  const [opened, setOpened] = useState<Record<number, boolean>>({});
  useGate(flipped >= 2 && Object.keys(opened).length >= 3, onDone);
  const extra = NEEDS.reduce((s, n) => s + (on[n.id] ? n.add : 0), 0);
  const base = 2.7;
  const fill = Math.min(1, (base + extra) / 5);
  const last = [...NEEDS].reverse().find((n) => on[n.id]);
  return (
    <div className="grid w-full gap-4">
      <div className="rounded-[24px] bg-cream-2 p-4">
        <p className="text-[14.5px] font-semibold">What raises how much water you need? Switch a few on.</p>
        <div className="mt-3 grid items-center gap-4 sm:grid-cols-[96px_1fr]">
          {/* the bottle */}
          <div className="mx-auto flex flex-col items-center">
            <div className="relative h-36 w-[72px] overflow-hidden rounded-[22px_22px_26px_26px] border-[3px] border-ink/70 bg-white/70">
              <div className="absolute left-1/2 top-0 h-3 w-8 -translate-x-1/2 rounded-b-md bg-ink/70" />
              <motion.div className="absolute inset-x-0 bottom-0 bg-[#8cc4e8]" animate={{ height: `${fill * 100}%` }} transition={{ duration: 0.6, ease: [0.3, 0.7, 0.2, 1] }}>
                <div className="absolute inset-x-0 top-0 h-1.5 bg-white/50" />
              </motion.div>
            </div>
            <motion.p key={extra} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} className="mt-1.5 text-center text-[13px] font-semibold tabular-nums">
              {extra === 0 ? "Usual day" : `+ about ${extra.toFixed(1)} L`}
            </motion.p>
          </div>
          <div>
            <div className="grid grid-cols-2 gap-2">
              {NEEDS.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  role="switch"
                  aria-checked={!!on[n.id]}
                  onClick={() => {
                    setOn((o) => ({ ...o, [n.id]: !o[n.id] }));
                    setFlipped((f) => f + 1);
                    track({ phase: "learn", screen: "water", event_type: "click", item_id: `need-${n.id}` });
                  }}
                  className={`flex items-center gap-2 rounded-2xl border-2 px-2.5 py-2 text-left text-[13.5px] font-semibold leading-tight transition-colors duration-300 ${on[n.id] ? "border-[#2f6f97] bg-[#e4eef3]" : "border-transparent bg-tray hover:border-ink/20"}`}
                >
                  <img src={n.img} alt="" className="illus h-9 w-9 shrink-0 object-contain" />
                  <span className="flex-1">{n.t}</span>
                  <span className={`relative h-5 w-8 shrink-0 rounded-full transition-colors duration-300 ${on[n.id] ? "bg-[#2f6f97]" : "bg-ink/20"}`}>
                    <motion.span className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow" animate={{ left: on[n.id] ? 14 : 2 }} transition={{ duration: 0.25 }} />
                  </span>
                </button>
              ))}
            </div>
            <AnimatePresence mode="wait">
              <motion.p key={last?.id ?? "none"} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2.5 text-[14px] leading-snug">
                {last ? last.line : "On a usual day, food and drinks together cover what you need."}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
        <p className="mt-2.5 text-[12px] leading-snug text-muted">
          Signs you may be low: feeling thirsty, a dry mouth, a headache or feeling tired. On a practice day, don&rsquo;t wait until you&rsquo;re thirsty. The extra amounts are rough illustrations, not targets.
        </p>
      </div>
      <div className="rounded-[24px] bg-cream-2 p-4">
        <p className="text-[14.5px] font-semibold">About a fifth of your water comes from food. Tap to see how much water each one is.</p>
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {WATER_FOODS.map((w, i) => (
            <button
              key={w.t}
              onClick={() => {
                setOpened((o) => ({ ...o, [i]: true }));
                track({ phase: "learn", screen: "water", event_type: "click", item_id: `water-${w.t}` });
              }}
              className="relative flex flex-col items-center overflow-hidden rounded-2xl bg-tray px-1 pb-2 pt-1 transition-transform active:scale-95"
            >
              <motion.span className="absolute inset-x-0 bottom-0 bg-[#9cc9e3]/45" initial={{ height: 0 }} animate={{ height: opened[i] ? `${w.v}%` : 0 }} transition={{ duration: 0.6, ease: [0.3, 0.7, 0.2, 1] }} />
              <img src={w.img} alt="" className="illus relative h-12 w-12 object-contain" />
              <span className="relative text-[12px] font-semibold">{w.t}</span>
              <span className="relative text-[12px] font-bold tabular-nums text-[#2f6f97]">{opened[i] ? `${w.v}% water` : "?"}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════ Supplements: food first ═══════════════ */

const SUPPS = [
  { id: "multi", img: F("vitamins"), name: "Multivitamin", tag: "Can't replace food", body: "It can fill a specific gap, but it brings no fiber, protein or the many other compounds in vegetables and fruit." },
  { id: "d", img: F("salmon"), name: "Vitamin D", tag: "Worth asking about in winter", body: "Far north, winter sun is too weak to make much. Food sources are few. A doctor can check your level and tell you if you need a supplement." },
  { id: "b12", img: F("egg"), name: "Vitamin B12", tag: "Needed if you're vegan", body: "B12 comes naturally only from animal foods, so vegans need fortified foods or a supplement." },
  { id: "iron", img: F("lentils"), name: "Iron", tag: "Only if a doctor finds it low", body: "Iron pills can cause harm when you don't need them. Food and absorption partners come first." },
  { id: "protein", img: F("protein-powder"), name: "Protein powder", tag: "Convenient, not necessary", body: "It's just another protein source. Most students can get enough from food spread across the day." },
  { id: "energy", img: F("energy-drink"), name: "Energy drink", tag: "Not fuel", body: "Caffeine and often sugar. It can make you feel alert, but it doesn't fill an eating gap — and it can wreck sleep." },
];

export function SupplementsLesson({ onDone }: { onDone?: () => void }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  useGate(Object.keys(open).length >= 4, onDone);
  return (
    <div className="grid w-full grid-cols-2 gap-2.5 sm:grid-cols-3">
      {SUPPS.map((s, i) => {
        const on = !!open[s.id];
        return (
          <motion.button
            key={s.id}
            onClick={() => {
              setOpen((o) => ({ ...o, [s.id]: true }));
              track({ phase: "learn", screen: "supplements", event_type: "click", item_id: `supp-${s.id}` });
            }}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="relative min-h-[170px] text-left [perspective:1000px]"
            aria-expanded={on}
          >
            <motion.div className="relative grid h-full min-h-[170px] w-full [transform-style:preserve-3d]" animate={{ rotateY: on ? 180 : 0 }} transition={{ type: "spring", stiffness: 140, damping: 16 }}>
              <div className="flex flex-col items-center justify-center rounded-[22px] bg-tray p-3 [grid-area:1/1] shadow-[0_8px_20px_-14px_rgba(46,27,18,.6)] [backface-visibility:hidden]">
                <img src={s.img} alt="" className="illus h-16 w-16 object-contain" />
                <p className="font-display mt-2 text-[17px] font-bold">{s.name}</p>
                <p className="text-[11.5px] text-muted">Tap to flip</p>
              </div>
              <div className="flex flex-col rounded-[22px] bg-night p-3.5 text-left [grid-area:1/1] text-[#f4e7d3] [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <p className="text-[12px] font-semibold text-[#e9b949]">{s.tag}</p>
                <p className="mt-1 text-[13px] leading-snug">{s.body}</p>
              </div>
            </motion.div>
          </motion.button>
        );
      })}
    </div>
  );
}
