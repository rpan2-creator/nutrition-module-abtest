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

const PEE = [
  { c: "#f7f2c4", t: "Pale straw — well hydrated." },
  { c: "#f3e88c", t: "Light yellow — hydrated." },
  { c: "#ecd862", t: "Yellow — you're fine; a glass with your next meal helps." },
  { c: "#e0bd3c", t: "Dark yellow — time to drink something." },
  { c: "#c99a2c", t: "Amber — you're likely low on fluids. Drink water now." },
  { c: "#a57422", t: "Brown or very dark — drink water; if it doesn't clear up, see a doctor." },
];
const WATER_FOODS = [
  { img: F("orange"), t: "Orange", v: 87 },
  { img: F("tomato"), t: "Tomatoes", v: 94 },
  { img: F("yogurt"), t: "Yogurt", v: 85 },
  { img: F("lentil-soup"), t: "Soup", v: 90 },
  { img: F("bread"), t: "Bread", v: 36 },
  { img: F("almonds"), t: "Almonds", v: 4 },
];

export function WaterLesson({ onDone }: { onDone?: () => void }) {
  const [shade, setShade] = useState(3);
  const [moved, setMoved] = useState(false);
  const [opened, setOpened] = useState<Record<number, boolean>>({});
  useGate(moved && Object.keys(opened).length >= 3, onDone);
  return (
    <div className="grid w-full gap-4">
      <div className="rounded-[24px] bg-cream-2 p-4">
        <p className="text-[14.5px] font-semibold">The quick check: what color is your pee?</p>
        <div className="mt-3 flex items-center gap-4">
          <motion.div className="relative h-28 w-16 shrink-0 overflow-hidden rounded-b-[18px] rounded-t-md border-2 border-ink/70 bg-white/60" aria-hidden>
            <motion.div className="absolute inset-x-0 bottom-0 h-[78%]" animate={{ background: PEE[shade].c }} transition={{ duration: 0.4 }} />
          </motion.div>
          <div className="flex-1">
            <input
              type="range"
              min={0}
              max={5}
              value={shade}
              onChange={(e) => {
                setShade(+e.target.value);
                setMoved(true);
              }}
              className="w-full accent-[#c8402a]"
              aria-label="Urine color"
            />
            <div className="mt-1 flex gap-1">
              {PEE.map((p, i) => (
                <span key={i} className={`h-3 flex-1 rounded-full ${i === shade ? "ring-2 ring-ink" : ""}`} style={{ background: p.c }} />
              ))}
            </div>
            <AnimatePresence mode="wait">
              <motion.p key={shade} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 text-[14px] leading-snug">
                {PEE[shade].t}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
        <p className="mt-2 text-[11.5px] text-muted">B vitamins (especially B2) can turn urine bright yellow for a few hours — that&rsquo;s not dehydration.</p>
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
              <motion.span className="absolute inset-x-0 bottom-0 bg-[#9cc9e3]/45" initial={{ height: 0 }} animate={{ height: opened[i] ? `${w.v}%` : 0 }} transition={{ type: "spring", stiffness: 90, damping: 14 }} />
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
            className="relative min-h-[170px] [perspective:1000px]"
            aria-expanded={on}
          >
            <motion.div className="relative h-full w-full [transform-style:preserve-3d]" animate={{ rotateY: on ? 180 : 0 }} transition={{ type: "spring", stiffness: 140, damping: 16 }}>
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-[22px] bg-tray p-3 shadow-[0_8px_20px_-14px_rgba(46,27,18,.6)] [backface-visibility:hidden]">
                <img src={s.img} alt="" className="illus h-16 w-16 object-contain" />
                <p className="font-display mt-2 text-[17px] font-bold">{s.name}</p>
                <p className="text-[11.5px] text-muted">Tap to flip</p>
              </div>
              <div className="absolute inset-0 flex flex-col rounded-[22px] bg-night p-3 text-left text-[#f4e7d3] [backface-visibility:hidden] [transform:rotateY(180deg)]">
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
