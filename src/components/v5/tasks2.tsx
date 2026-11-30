"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Condition } from "@/lib/session";
import { TaskFrame, type TaskApi } from "./TaskFrame";
import { ART, F, FoodCard, Mark, Meter, PlateScene, Stepper, useDrag } from "./kit5";

type P = { condition: Condition; onDone: () => void };

/* ═══════════════ T7 · Find the partner ═══════════════ */

export const PLATES = [
  { id: "soup", title: "Lentil soup", sub: "plant iron", imgs: [F("lentil-soup")], need: "pepper", line: "Lentils bring plant iron; vitamin C from bell pepper helps your body absorb it." },
  { id: "salad", title: "Carrot + spinach salad, no dressing", sub: "vitamin A", imgs: [F("carrot"), F("spinach")], need: "oil", line: "Vitamin A is fat-soluble: a little olive oil helps you absorb it." },
  { id: "cereal", title: "Cereal for a dairy-free breakfast", sub: "needs calcium", imgs: [F("cereal")], need: "soy", line: "Fortified soy milk brings calcium (and usually vitamin D, which helps absorb it)." },
];
const PARTNERS = [
  { id: "pepper", label: "Bell pepper", img: F("bell-pepper") },
  { id: "oil", label: "Olive oil", img: F("olive-oil") },
  { id: "soy", label: "Fortified soy milk", img: F("soy-milk") },
  { id: "tea", label: "Black tea", img: F("tea") },
  { id: "almond", label: "Almond milk (unfortified)", img: F("almond-milk") },
];

export function PartnersTask({ condition, onDone }: P) {
  return (
    <TaskFrame<Record<string, string>>
      id="T7-partners"
      kc="absorption"
      condition={condition}
      who="Three meals, each missing a partner"
      scenario={<>Each plate has a nutrient your body won&rsquo;t make the most of on its own.</>}
      prompt="Drag the best partner onto each plate."
      grade={(a) => {
        const right = PLATES.filter((p) => a[p.id] === p.need).length;
        return {
          correct: right === 3,
          headline: `${right} of 3 plates paired`,
          lines: [
            ...PLATES.map((p) => ({ tone: (a[p.id] === p.need ? "ok" : "wrong") as "ok" | "wrong", text: `${p.title}: ${p.line}` })),
            ...(Object.values(a).includes("tea") ? [{ tone: "wrong" as const, text: "Black tea at the meal blocks some plant-iron absorption — have it between meals." }] : []),
            ...(Object.values(a).includes("almond") ? [{ tone: "wrong" as const, text: "Unfortified almond milk brings very little calcium." }] : []),
          ],
        };
      }}
      scaffold="Think: which nutrient is on the plate → what helps the body take it in."
      why="Eating a nutrient isn't the same as absorbing it. Vitamin C helps your body take in plant iron; fat-soluble vitamins (A, D, E, K) need a little fat; calcium comes best from foods that actually carry it — dairy or fortified plant milk — and vitamin D helps you absorb it. Tea and coffee at a meal do the opposite for iron."
      points={[
        { id: "c-iron", text: "Vitamin C helps absorb plant iron" },
        { id: "fat", text: "Vitamins A, D, E, K need a little fat" },
        { id: "calcium", text: "Calcium: choose a food that carries it (fortified soy milk), not unfortified almond milk" },
      ]}
      onDone={onDone}
    >
      {(api) => <PartnerBoard api={api} />}
    </TaskFrame>
  );
}

export function PartnerBoard({ api }: { api: TaskApi<Record<string, string>> }) {
  const [a, setA] = useState<Record<string, string>>({});
  const d = useDrag(api.locked);
  const put = (plate: string, id: string) => {
    const n = { ...a, [plate]: id };
    setA(n);
    api.set(n, PLATES.every((p) => n[p.id]));
  };
  return (
    <div>
      <div className="flex flex-wrap justify-center gap-2">
        {PARTNERS.map((p) => (
          <FoodCard key={p.id} img={p.img} label={p.label} className="w-[110px]" active={d.selected === p.id} disabled={api.locked} {...d.card(p.id, p.img, (z) => put(z, p.id))} />
        ))}
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {PLATES.map((p) => {
          const partner = PARTNERS.find((x) => x.id === a[p.id]);
          return (
            <div key={p.id} {...d.zone(p.id)} className={`rounded-[24px] border-2 p-3 text-center transition-colors ${d.hot === p.id ? "border-ink bg-cream-2" : d.selected ? "cursor-pointer border-dashed border-ink/40" : "border-line"}`}>
              <div className="flex items-start justify-between text-left">
                <div>
                  <p className="text-[14px] font-semibold leading-tight">{p.title}</p>
                  <p className="text-[12px] text-muted">{p.sub}</p>
                </div>
                {api.revealed && <Mark ok={a[p.id] === p.need} />}
              </div>
              <PlateScene size={200} items={[...p.imgs.map((img, i) => ({ key: img + i, img, scale: 1.4 })), ...(partner ? [{ key: partner.id, img: partner.img, scale: 1 }] : [])]} />
              <p className="mt-1 min-h-[20px] text-[12.5px] font-semibold">{partner ? `+ ${partner.label}` : "Drop a partner here"}</p>
            </div>
          );
        })}
      </div>
      {d.ghostEl}
    </div>
  );
}

/* ═══════════════ T8 · E3 Maya's lunch (iron) ═══════════════ */

const IRON_ADDS = [
  { id: "lentils", label: "Lentils", img: F("lentils"), iron: 28 },
  { id: "tofu", label: "Tofu", img: F("tofu"), iron: 22 },
  { id: "pepper", label: "Bell pepper", img: F("bell-pepper"), boost: true },
  { id: "orange", label: "An orange", img: F("orange"), boost: true },
  { id: "spinach2", label: "More spinach", img: F("spinach"), iron: 3 },
  { id: "milk", label: "Glass of milk", img: F("milk"), iron: 0 },
  { id: "pill", label: "High-dose iron pill", img: F("vitamins"), iron: 0 },
];
type MayaPlan = { adds: string[]; teaLater: boolean };
function mayaIron(p: MayaPlan) {
  let base = 8; // spinach salad, poorly absorbed
  for (const id of p.adds) base += IRON_ADDS.find((x) => x.id === id)?.iron ?? 0;
  const boost = p.adds.some((id) => IRON_ADDS.find((x) => x.id === id)?.boost) ? 1.8 : 1;
  const tea = p.teaLater ? 1 : 0.55;
  return Math.min(100, base * boost * tea);
}

export function MayaIronTask({ condition, onDone }: P) {
  return (
    <TaskFrame<MayaPlan>
      id="E3"
      kc="absorption"
      condition={condition}
      portrait={ART.maya}
      who="Maya, vegetarian, cross-country runner"
      scenario={<>Maya is often tired at practice. Her usual lunch is a big spinach salad with a cup of black tea, and she thinks the spinach covers her iron.</>}
      prompt="Change Maya's lunch so she absorbs as much iron as she can."
      grade={(p) => {
        const src = p.adds.includes("lentils") || p.adds.includes("tofu");
        const c = p.adds.includes("pepper") || p.adds.includes("orange");
        const pill = p.adds.includes("pill");
        return {
          correct: src && c && p.teaLater && !pill,
          headline: `Iron absorbed: about ${Math.round(mayaIron(p))} out of 100 on our scale`,
          lines: [
            { tone: src ? "ok" : "wrong", text: src ? "A better plant-iron source (lentils or tofu) is on the plate." : "Spinach's iron is poorly absorbed — add a better source like lentils or tofu." },
            { tone: c ? "ok" : "wrong", text: c ? "Vitamin C from the pepper or orange helps her absorb plant iron." : "Nothing with vitamin C — that's the partner that helps plant iron." },
            { tone: p.teaLater ? "ok" : "wrong", text: p.teaLater ? "Tea moved between meals, so it doesn't block absorption." : "Tea at the meal blocks some iron absorption — moving it fixes that." },
            ...(pill ? [{ tone: "wrong" as const, text: "High-dose iron pills can cause harm. If Maya's worried about low iron, that's a question for a doctor; food changes come first." }] : []),
            ...(p.adds.includes("spinach2") ? [{ tone: "info" as const, text: "More spinach barely helps — very little of its iron gets absorbed." }] : []),
          ],
        };
      }}
      scaffold="Think: how well is spinach's iron absorbed → what helps plant iron → what blocks it."
      why="Plant iron is harder to absorb than iron from meat, and spinach's iron is especially poorly absorbed. So: add a better plant source (lentils, tofu, beans), pair it with vitamin C (bell pepper, orange), and move tea or coffee to between meals. That combination can roughly double what Maya actually takes in — no pill needed."
      points={[
        { id: "source", text: "Adds a better plant-iron source (lentils or tofu)" },
        { id: "c", text: "Pairs it with vitamin C (pepper or orange)" },
        { id: "tea", text: "Moves the tea between meals so it doesn't block absorption" },
      ]}
      onDone={onDone}
    >
      {(api) => <MayaLunch api={api} />}
    </TaskFrame>
  );
}

function MayaLunch({ api }: { api: TaskApi<MayaPlan> }) {
  const [plan, setPlan] = useState<MayaPlan>({ adds: [], teaLater: false });
  const d = useDrag(api.locked);
  const upd = (n: MayaPlan) => {
    setPlan(n);
    api.set(n, n.adds.length > 0 || n.teaLater);
  };
  const add = (id: string) => !plan.adds.includes(id) && plan.adds.length < 3 && upd({ ...plan, adds: [...plan.adds, id] });
  const iron = mayaIron(plan);
  return (
    <div>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
        {IRON_ADDS.map((x) => (
          <FoodCard key={x.id} img={x.img} label={x.label} used={plan.adds.includes(x.id)} active={d.selected === x.id} disabled={api.locked || plan.adds.includes(x.id)} {...d.card(x.id, x.img, () => add(x.id))} />
        ))}
      </div>
      <p className="mt-2 text-[12.5px] text-muted">Up to three add-ons. Tap one on the tray to take it back off.</p>
      <div className="mt-4 grid items-center gap-5 md:grid-cols-[1fr_220px]">
        <div {...d.zone("tray")} className={`relative rounded-[28px] p-2 transition-colors ${d.hot === "tray" ? "bg-cream-2" : ""} ${d.selected ? "cursor-pointer" : ""}`}>
          <div className="relative mx-auto aspect-[1185/856] w-full max-w-[460px]">
            <img src={ART.tray} alt="" className="illus absolute inset-0 h-full w-full" />
            <img src={ART.plate} alt="" className="illus absolute left-[8%] top-[12%] w-[58%]" />
            <img src={F("spinach")} alt="" className="illus absolute left-[18%] top-[14%] w-[26%]" />
            <img src={F("tomato")} alt="" className="illus absolute left-[38%] top-[30%] w-[16%]" />
            <AnimatePresence>
              {plan.adds.map((id, i) => {
                const x = IRON_ADDS.find((y) => y.id === id)!;
                return (
                  <motion.button
                    key={id}
                    onClick={(e) => {
                      if (d.selected) return; // a picked card is being dropped on the tray
                      e.stopPropagation();
                      if (!api.locked) upd({ ...plan, adds: plan.adds.filter((y) => y !== id) });
                    }}
                    className="absolute w-[19%]"
                    style={{ left: `${14 + i * 15}%`, top: `${40 + (i % 2) * 6}%` }}
                    initial={{ y: -80, opacity: 0, scale: 0.5 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    exit={{ y: -40, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 230, damping: 15 }}
                    aria-label={`Remove ${x.label}`}
                  >
                    <img src={x.img} alt="" className="illus w-full" />
                  </motion.button>
                );
              })}
            </AnimatePresence>
            {/* the tea: on the tray, or moved off to "later" */}
            <motion.button
              onClick={(e) => {
                if (d.selected) return;
                e.stopPropagation();
                if (!api.locked) upd({ ...plan, teaLater: !plan.teaLater });
              }}
              className="absolute w-[24%]"
              animate={plan.teaLater ? { left: "104%", top: "-8%", rotate: 12, scale: 0.8 } : { left: "70%", top: "18%", rotate: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 140, damping: 16 }}
              aria-label={plan.teaLater ? "Bring the tea back to lunch" : "Move the tea to between meals"}
            >
              <img src={F("tea")} alt="" className="illus w-full" />
              <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-2 py-0.5 text-[10.5px] font-semibold text-white">{plan.teaLater ? "2 hours later" : "with lunch"}</span>
            </motion.button>
          </div>
          <p className="mt-6 text-center text-[12.5px] text-muted">Tap the tea to move it to between meals (or back).</p>
        </div>
        <div className="rounded-[22px] bg-cream-2 p-4">
          <img src={ART.maya} alt="" className={`illus mx-auto h-24 w-24 rounded-full object-cover transition-[filter] ${api.revealed && iron >= 45 ? "" : "grayscale-[35%]"}`} />
          <div className="mt-3">
            <Meter label="Iron Maya absorbs" value={iron} color="#8f1d3a" hide={!api.revealed} />
          </div>
          <p className="mt-2 text-[12px] leading-snug text-muted">{api.revealed ? "Simplified model: direction of each effect, not exact amounts." : "Lock in to see how much iron she absorbs."}</p>
        </div>
      </div>
      {d.ghostEl}
    </div>
  );
}

/* ═══════════════ T9 · Size it with your hand (from v2 Part 3) ═══════════════ */

export const PORTIONS = [
  { id: "rice", food: F("rice"), hand: F("hand-fist"), n: 2, unit: "fists", each: "1 fist ≈ 1 cup", options: ["½ cup", "1 cup", "2 cups", "4 cups"], correct: "2 cups" },
  { id: "salmon", food: F("salmon"), hand: F("hand-palm"), n: 2, unit: "palms", each: "1 palm ≈ 3 oz", options: ["2 oz", "3 oz", "6 oz", "12 oz"], correct: "6 oz" },
  { id: "pb", food: F("peanut-butter"), hand: F("hand-thumb"), n: 2, unit: "thumbs", each: "1 thumb ≈ 1 tbsp", options: ["1 tsp", "2 tbsp", "4 tbsp", "1 cup"], correct: "2 tbsp" },
];

export function PortionTask({ condition, onDone }: P) {
  return (
    <TaskFrame<Record<string, string>>
      id="T9-portions"
      kc="portion_estimation"
      condition={condition}
      who="Dining hall, no labels in sight"
      scenario={<>You measured three servings with your hand. Turn each one into a real amount.</>}
      prompt="Pick the amount each serving is closest to."
      grade={(a) => {
        const right = PORTIONS.filter((p) => a[p.id] === p.correct).length;
        return {
          correct: right === 3,
          headline: `${right} of 3 sized right`,
          lines: PORTIONS.map((p) => ({ tone: (a[p.id] === p.correct ? "ok" : "wrong") as "ok" | "wrong", text: `${p.n} ${p.unit} × (${p.each}) = ${p.correct}.` })),
        };
      }}
      scaffold="Think: what does one hand unit equal → how many units are there."
      why="Your hand is a rough measuring tool you always have: a fist is about 1 cup, a palm about 3 oz of meat or fish, a thumb about a tablespoon. Count the units, multiply, and you have the amount — no scale or label needed. These are references for sizing a plate, not how much anyone should eat."
      points={[
        { id: "units", text: "Fist ≈ 1 cup, palm ≈ 3 oz, thumb ≈ 1 tbsp" },
        { id: "count", text: "Count the hand units and multiply" },
        { id: "ref", text: "It's a rough reference, not a rule for how much to eat" },
      ]}
      onDone={onDone}
    >
      {(api) => <Portions api={api} />}
    </TaskFrame>
  );
}

export function Portions({ api }: { api: TaskApi<Record<string, string>> }) {
  const [a, setA] = useState<Record<string, string>>({});
  const [guide, setGuide] = useState(false);
  return (
    <div>
      <button onClick={() => setGuide(!guide)} className="mb-3 flex items-center gap-2 rounded-full border border-line bg-porcelain px-3 py-1.5 text-[13px] font-semibold hover:border-ink" aria-expanded={guide}>
        <img src={F("hand-palm")} alt="" className="illus h-6 w-6" />
        {guide ? "Fist ≈ 1 cup · Palm ≈ 3 oz · Thumb ≈ 1 tbsp" : "Show the hand guide"}
      </button>
      <div className="grid gap-3 md:grid-cols-3">
        {PORTIONS.map((p) => (
          <div key={p.id} className="rounded-[24px] bg-cream-2 p-4">
            <div className="relative mx-auto flex h-40 items-end justify-center">
              <motion.img src={p.food} alt="" className="illus absolute top-0 h-28 w-28 object-contain" initial={{ y: -10 }} animate={{ y: [0, -4, 0] }} transition={{ duration: 3, repeat: Infinity }} />
              <div className="relative flex gap-1">
                {Array.from({ length: p.n }).map((_, i) => (
                  <motion.img key={i} src={p.hand} alt="" className="illus h-16 w-16 object-contain" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 + i * 0.25 }} />
                ))}
              </div>
            </div>
            <p className="mt-2 text-center text-[14px] font-semibold">
              {p.n} {p.unit}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {p.options.map((o) => {
                const on = a[p.id] === o;
                const right = api.revealed && o === p.correct;
                return (
                  <button
                    key={o}
                    disabled={api.locked}
                    onClick={() => {
                      const n = { ...a, [p.id]: o };
                      setA(n);
                      api.set(n, PORTIONS.every((x) => n[x.id]));
                    }}
                    className={`rounded-xl border-2 px-2 py-2 text-[14px] font-semibold transition-[border-color,transform] active:scale-95 ${right ? "border-ok bg-ok-tint pop" : api.revealed && on ? "border-wrong bg-wrong-tint" : on ? "border-ink bg-tray" : "border-transparent bg-tray hover:border-ink/30"}`}
                  >
                    {o}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════ T10 · E4 Riley's lighter lunch ═══════════════ */

type Riley = { rice: number; chicken: number; veg: number; sauce: "creamy3" | "creamy1" | "oil" | "salsa" };
const SAUCES = [
  { id: "creamy3", label: "Creamy sauce, 3 thumbs", img: F("oil-spoon"), kcal: 210 },
  { id: "creamy1", label: "Creamy sauce, 1 thumb", img: F("oil-spoon"), kcal: 70 },
  { id: "oil", label: "Olive oil (½ tbsp) + lemon", img: F("lemon"), kcal: 60 },
  { id: "salsa", label: "Salsa", img: F("tomato"), kcal: 20 },
] as const;
const rileyKcal = (r: Riley) => r.rice * 205 + r.chicken * 140 + r.veg * 50 + SAUCES.find((s) => s.id === r.sauce)!.kcal;

export function RileyTask({ condition, onDone }: P) {
  return (
    <TaskFrame<Riley>
      id="E4"
      kc="portion_adjust"
      condition={condition}
      portrait={ART.riley}
      who="Riley, lunch at 12, class until 4"
      scenario={<>Riley feels sluggish after this lunch and wants something lighter that still lasts until class ends: three fists of rice, a palm of chicken and three thumbs of creamy sauce.</>}
      prompt="Adjust Riley's plate."
      hint="Don't delete whole roles. Which items hide a lot of energy in a small amount, and which portion is bigger than it needs to be?"
      solution={<>Keep the chicken, cut the rice to 1–2 fists, add vegetables, and make the creamy sauce smaller or swap it for a lighter one.</>}
      explainPrompt="Which change cut the most energy, and why didn't you remove it completely?"
      grade={(r) => {
        const rice = r.rice >= 1 && r.rice <= 2;
        const prot = r.chicken >= 1;
        const veg = r.veg >= 1;
        const sauce = r.sauce !== "creamy3";
        return {
          correct: rice && prot && veg && sauce,
          headline: `About ${rileyKcal(r)} kcal (was 965)`,
          lines: [
            { tone: rice ? "ok" : "wrong", text: r.rice === 0 ? "No rice means no carbohydrate to fuel the afternoon of class." : r.rice === 3 ? "Three fists of rice is still the biggest, densest part of the plate." : "Rice cut back, not removed — still fuel for the afternoon." },
            { tone: prot ? "ok" : "wrong", text: prot ? "Chicken stays: protein is what makes lunch last." : "Without the chicken there's no protein, so lunch won't last until 4." },
            { tone: veg ? "ok" : "wrong", text: veg ? "Vegetables add volume and fiber for very little energy." : "Add a fist of vegetables: more food on the plate, little energy." },
            { tone: sauce ? "ok" : "wrong", text: sauce ? "The creamy sauce is smaller or swapped — it was carrying a lot of energy, mostly saturated fat." : "Three thumbs of creamy sauce carry about 200 kcal, mostly saturated fat, in a tiny amount." },
          ],
        };
      }}
      scaffold="Think: which parts are energy-dense → what has to stay so lunch lasts → what adds volume cheaply."
      why="Making a meal lighter works best by adjusting amounts, not deleting roles. The creamy sauce carries a lot of energy in a small amount, and three fists of rice is a big portion — shrink those. Keep the chicken (protein makes it last) and some rice (fuel), and add vegetables for volume. Riley's lunch drops by roughly a third and still lasts until 4."
      points={[
        { id: "amount", text: "Changes amounts instead of removing whole foods" },
        { id: "dense", text: "Shrinks or swaps the energy-dense sauce" },
        { id: "keep", text: "Keeps protein and some carbohydrate; adds vegetables" },
      ]}
      onDone={onDone}
    >
      {(api) => <RileyPlate api={api} />}
    </TaskFrame>
  );
}

function RileyPlate({ api }: { api: TaskApi<Riley> }) {
  const [r, setR] = useState<Riley>({ rice: 3, chicken: 1, veg: 0, sauce: "creamy3" });
  const touched = useRef(false);
  const upd = (n: Riley) => {
    setR(n);
    touched.current = true;
    api.set(n, true);
  };
  const items = [
    ...Array.from({ length: r.rice }).map((_, i) => ({ key: `rice${i}`, img: F("rice"), scale: 0.9 })),
    ...Array.from({ length: r.chicken }).map((_, i) => ({ key: `ch${i}`, img: F("chicken"), scale: 1 })),
    ...Array.from({ length: r.veg }).map((_, i) => ({ key: `veg${i}`, img: F("broccoli"), scale: 0.85 })),
    { key: `sauce-${r.sauce}`, img: SAUCES.find((s) => s.id === r.sauce)!.img, scale: 0.7 },
  ];
  const kcal = rileyKcal(r);
  return (
    <div className="grid items-center gap-6 md:grid-cols-[1fr_1fr]">
      <div>
        <PlateScene items={items} size={320} />
        <div className="mx-auto mt-4 max-w-[320px]">
          <Meter label="Energy on the plate" value={kcal} max={1000} color="var(--carb)" unit=" kcal" target={965} />
          <p className="mt-1 text-[11.5px] text-muted">The tick marks where it started (965 kcal). Typical values.</p>
        </div>
      </div>
      <div className="grid gap-3">
        {(
          [
            ["rice", "White rice", F("hand-fist"), 3],
            ["chicken", "Chicken", F("hand-palm"), 2],
            ["veg", "Vegetables", F("hand-fist"), 2],
          ] as const
        ).map(([k, label, hand, max]) => (
          <div key={k} className="flex items-center justify-between gap-3 rounded-2xl bg-cream-2 px-3 py-2">
            <span className="flex items-center gap-2 text-[14px] font-semibold">
              <img src={k === "rice" ? F("rice") : k === "chicken" ? F("chicken") : F("broccoli")} alt="" className="illus h-9 w-9" />
              {label}
            </span>
            <Stepper label={label} value={r[k]} max={max} unitImg={hand} disabled={api.locked} onChange={(n) => upd({ ...r, [k]: n })} />
          </div>
        ))}
        <div className="rounded-2xl bg-cream-2 p-3">
          <p className="text-[13px] font-semibold">Sauce</p>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {SAUCES.map((s) => (
              <button
                key={s.id}
                disabled={api.locked}
                onClick={() => upd({ ...r, sauce: s.id })}
                className={`flex items-center gap-2 rounded-xl border-2 bg-tray px-2 py-1.5 text-left text-[12.5px] font-semibold leading-tight transition-colors ${r.sauce === s.id ? "border-ink" : "border-transparent hover:border-ink/30"}`}
              >
                <img src={s.img} alt="" className="illus h-7 w-7" />
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════ T11 · Plan Jamie's day ═══════════════ */

type Pick = { id: string; label: string; imgs: string[] };
const SLOTS: { id: "b" | "l" | "s" | "d"; time: string; title: string; options: Pick[] }[] = [
  {
    id: "b",
    time: "8:00",
    title: "Breakfast",
    options: [
      { id: "skip", label: "Skip it, sleep in", imgs: [] },
      { id: "coffee", label: "Just a coffee", imgs: [F("coffee")] },
      { id: "donut", label: "Doughnut + iced latte", imgs: [F("doughnut"), F("iced-latte")] },
      { id: "oats", label: "Oatmeal, milk, banana", imgs: [F("oatmeal"), F("milk"), F("banana")] },
      { id: "eggs", label: "Eggs on toast + orange", imgs: [F("egg"), F("bread"), F("orange")] },
    ],
  },
  {
    id: "l",
    time: "12:30",
    title: "Lunch",
    options: [
      { id: "skip", label: "Skip it", imgs: [] },
      { id: "chips", label: "Chips + soda", imgs: [F("chips"), F("soda")] },
      { id: "burger", label: "Double burger + fries", imgs: [F("burger"), F("fries")] },
      { id: "sandwich", label: "Turkey sandwich + apple", imgs: [F("sandwich"), F("apple")] },
      { id: "bowl", label: "Rice, chicken, broccoli", imgs: [F("rice"), F("chicken"), F("broccoli")] },
    ],
  },
  {
    id: "s",
    time: "4:00",
    title: "Before practice",
    options: [
      { id: "skip", label: "Nothing", imgs: [] },
      { id: "energy", label: "Energy drink", imgs: [F("energy-drink")] },
      { id: "burger", label: "Burger + fries", imgs: [F("burger"), F("fries")] },
      { id: "banana", label: "Banana + yogurt", imgs: [F("banana"), F("yogurt")] },
      { id: "pretzels", label: "Pretzels + water", imgs: [F("pretzels"), F("water")] },
    ],
  },
  {
    id: "d",
    time: "7:30",
    title: "Dinner",
    options: [
      { id: "late", label: "Wait — big pasta at 10:30 pm", imgs: [F("spaghetti")] },
      { id: "ramen", label: "Instant ramen", imgs: [F("ramen")] },
      { id: "meal", label: "Salmon, rice, veg", imgs: [F("salmon"), F("brown-rice"), F("broccoli")] },
      { id: "skip", label: "Skip — too tired", imgs: [] },
    ],
  },
];
type Day = Record<"b" | "l" | "s" | "d", string>;
type Moment = { id: string; at: string; title: string; ok: boolean; img: string; text: string };

function playDay(p: Day): Moment[] {
  const amOk = p.b === "oats" || p.b === "eggs";
  const amText =
    p.b === "skip" || p.b === "coffee"
      ? "Nothing in the tank since last night. Jamie can't focus."
      : p.b === "donut"
        ? "That fast energy faded by 10. Now Jamie is running low."
        : "Carbohydrate plus protein and fiber: Jamie is still sharp.";
  const pmOk = p.l === "sandwich" || p.l === "bowl";
  const pmText =
    p.l === "skip"
      ? "Running on empty since breakfast."
      : p.l === "chips"
        ? "Chips and soda came fast and faded fast. Jamie's running low."
        : p.l === "burger"
          ? "A huge, greasy lunch — Jamie feels heavy and sleepy."
          : "A balanced lunch is still doing its job.";
  const prOk = p.s === "banana" || p.s === "pretzels" || (p.s === "skip" && false);
  const prText =
    p.s === "burger"
      ? "A heavy meal an hour before practice is still sitting in Jamie's stomach."
      : p.s === "energy"
        ? "Caffeine and sugar, then nothing. Legs are empty by 6."
        : p.s === "skip"
          ? "Four and a half hours since lunch. Jamie runs out of fuel halfway through."
          : "A light carbohydrate snack an hour before: fuel without a heavy stomach.";
  const bedOk = p.d === "meal";
  const bedImg = p.d === "late" ? ART.jamie.full : bedOk ? ART.jamie.sleep : ART.jamie.tired;
  const bedText =
    p.d === "late"
      ? "A big plate at 10:30, then straight to bed. Too full to sleep."
      : p.d === "skip"
        ? "Starving at 11 after practice, raiding the vending machine."
        : p.d === "ramen"
          ? "Ramen after practice: mostly refined starch and salt, little protein to recover."
          : "A real dinner after practice: protein to recover, and time to digest before bed.";
  return [
    { id: "am", at: "10:30 am", title: "Morning class", ok: amOk, img: amOk ? ART.jamie.focused : ART.jamie.tired, text: amText },
    { id: "pm", at: "2:30 pm", title: "Afternoon class", ok: pmOk, img: pmOk ? ART.jamie.focused : ART.jamie.tired, text: pmText },
    { id: "pr", at: "6:00 pm", title: "Soccer practice", ok: prOk, img: prOk ? ART.jamie.run : ART.jamie.exhausted, text: prText },
    { id: "bed", at: "11:00 pm", title: "Bedtime", ok: bedOk, img: bedImg, text: bedText },
  ];
}

export function JamieDayTask({ condition, onDone }: P) {
  return (
    <TaskFrame<Day>
      id="T11-jamie"
      kc="needs_timing"
      condition={condition}
      portrait={ART.jamie.focused}
      who="Jamie: class 9–12 and 1–4, soccer 5–7, bed at 11"
      scenario={<>Plan what Jamie eats and when. Then watch Jamie&rsquo;s day play out.</>}
      prompt="Pick one option for each part of Jamie's day."
      lockLabel="Lock in and play Jamie's day"
      grade={(p) => {
        const m = playDay(p);
        const good = m.filter((x) => x.ok).length;
        return {
          correct: good === 4,
          headline: `${good} of 4 moments go well`,
          lines: m.map((x) => ({ tone: (x.ok ? "ok" : "wrong") as "ok" | "wrong", text: `${x.at} — ${x.title}: ${x.text}` })),
        };
      }}
      explainPrompt="Before Jamie's day plays: why did you plan it this way? Write one sentence."
      scaffold="Think: how long between meals → what's coming next (class, practice, sleep) → how heavy should it be."
      why={
        <>
          What helps depends on two things: <strong>how long since Jamie last ate</strong>, and <strong>what&rsquo;s coming next</strong>. Eating about every 4 hours keeps
          energy steady through class. Before practice, a light carbohydrate snack about an hour ahead gives fuel without a heavy stomach. After practice, a real dinner with
          protein helps recovery — and eating it early leaves time to digest before bed.
        </>
      }
      points={[
        { id: "gap", text: "No long gaps: something about every 4 hours" },
        { id: "before", text: "Light, easy-to-digest carbohydrate about an hour before practice" },
        { id: "after", text: "A real dinner after practice, not a huge meal right before bed" },
      ]}
      onDone={onDone}
    >
      {(api) => <JamiePlanner api={api} />}
    </TaskFrame>
  );
}

function JamiePlanner({ api }: { api: TaskApi<Day> }) {
  const [p, setP] = useState<Partial<Day>>({});
  const [step, setStep] = useState(-1);
  const choose = (slot: keyof Day, id: string) => {
    const n = { ...p, [slot]: id };
    setP(n);
    api.set(n as Day, SLOTS.every((s) => n[s.id]));
  };
  const moments = useMemo(() => (api.locked && SLOTS.every((s) => p[s.id]) ? playDay(p as Day) : []), [api.locked, p]);
  // play the day one moment at a time once the answer is revealed
  useEffect(() => {
    if (!api.revealed) return;
    setStep(0);
    const ids = [1, 2, 3].map((k) => setTimeout(() => setStep(k), k * 1400));
    return () => ids.forEach(clearTimeout);
  }, [api.revealed]);

  return (
    <div>
      {/* the day's timeline */}
      <div className="relative mb-4 overflow-hidden rounded-2xl bg-cream-2 px-3 py-2">
        <div className="relative h-8">
          {[
            [9, 12, "Class"],
            [13, 16, "Class"],
            [17, 19, "Soccer"],
            [23, 24, "Bed"],
          ].map(([a, b, l]) => (
            <span key={String(l) + a} className={`absolute top-1 grid h-6 place-items-center overflow-hidden truncate rounded-lg px-1 text-[10px] font-semibold sm:text-[11px] ${l === "Soccer" ? "bg-red/15 text-red-2" : l === "Bed" ? "bg-night text-white" : "bg-ink/10"}`} style={{ left: `${(((a as number) - 7) / 17) * 100}%`, width: `${(((b as number) - (a as number)) / 17) * 100}%` }}>
              {l}
            </span>
          ))}
          {SLOTS.map((s) => {
            const h = s.id === "b" ? 8 : s.id === "l" ? 12.5 : s.id === "s" ? 16 : p.d === "late" ? 22.5 : 19.5;
            return (
              <motion.span key={s.id} className="absolute top-0 grid h-8 w-8 -translate-x-1/2 place-items-center overflow-hidden rounded-full bg-tray ring-2 ring-ink" animate={{ left: `${((h - 7) / 17) * 100}%`, opacity: p[s.id] && p[s.id] !== "skip" ? 1 : 0.25, scale: p[s.id] && p[s.id] !== "skip" ? 1 : 0.8 }}>
                {(() => {
                  const img = s.options.find((o) => o.id === p[s.id])?.imgs[0];
                  return img ? <img src={img} alt="" className="illus h-7 w-7 object-contain" /> : <span className="h-1.5 w-1.5 rounded-full bg-ink/40" />;
                })()}
              </motion.span>
            );
          })}
        </div>
      </div>

      {!api.revealed ? (
        <div className="grid gap-3 lg:grid-cols-4 sm:grid-cols-2">
          {SLOTS.map((s) => (
            <div key={s.id} className="rounded-[22px] border border-line p-3">
              <p className="flex items-baseline justify-between">
                <span className="font-display text-[19px] font-bold">{s.title}</span>
                <span className="text-[12.5px] font-semibold text-muted">{s.time}</span>
              </p>
              <div className="mt-2 grid gap-1.5">
                {s.options.map((o) => {
                  const on = p[s.id] === o.id;
                  return (
                    <motion.button
                      key={o.id}
                      whileTap={{ scale: 0.97 }}
                      disabled={api.locked}
                      onClick={() => choose(s.id, o.id)}
                      className={`flex items-center gap-2.5 rounded-2xl border-2 bg-tray px-2 py-1.5 text-left transition-[border-color,background-color] ${on ? "border-ink bg-cream-2" : "border-transparent hover:border-ink/25"} disabled:cursor-default`}
                      aria-pressed={on}
                    >
                      <span className={`relative h-11 w-11 shrink-0 ${o.imgs.length ? "" : "grid place-items-center rounded-full border-2 border-dashed border-line"}`}>
                        {o.imgs.length ? (
                          o.imgs.map((src, k) => (
                            <img
                              key={src}
                              src={src}
                              alt=""
                              className="illus absolute object-contain"
                              style={o.imgs.length === 1 ? { inset: 0, width: "100%", height: "100%" } : { width: "70%", height: "70%", left: `${(k * 30) / (o.imgs.length - 1)}%`, top: k % 2 ? "30%" : "0%" }}
                            />
                          ))
                        ) : (
                          <span className="text-[11px] font-semibold text-muted">none</span>
                        )}
                      </span>
                      <span className="text-[12.5px] font-semibold leading-tight">{o.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {moments.map((m, i) => (
            <AnimatePresence key={m.id}>
              {step >= i && (
                <motion.div
                  initial={{ opacity: 0, y: 30, rotate: -2 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 160, damping: 16 }}
                  className={`relative overflow-hidden rounded-[24px] p-3 ${m.ok ? "bg-ok-tint" : "bg-wrong-tint"}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[12.5px] font-semibold text-muted">{m.at}</span>
                    <Mark ok={m.ok} />
                  </div>
                  <p className="font-display text-[18px] font-bold">{m.title}</p>
                  <motion.img src={m.img} alt="" className="illus mx-auto my-2 h-36 w-auto object-contain" initial={{ scale: 0.7 }} animate={m.ok ? { scale: [0.7, 1.08, 1] } : { scale: 1, x: [0, -4, 4, -2, 0] }} transition={{ duration: 0.7 }} />
                  <p className="text-[13.5px] leading-snug">{m.text}</p>
                </motion.div>
              )}
            </AnimatePresence>
          ))}
        </div>
      )}
    </div>
  );
}

/* ═══════════════ T12 · E5 Lee's pasta before practice (from v2 Part 4) ═══════════════ */

const LEE_OPTS = [
  { id: "salad", label: "Swap the pasta for a big salad", img: F("creamy-salad") },
  { id: "half", label: "Cut the pasta in half", img: F("pasta") },
  { id: "chicken", label: "Add a palm of chicken", img: F("chicken") },
  { id: "broccoli", label: "Add a fist of broccoli", img: F("broccoli") },
  { id: "banana", label: "A banana around 4 pm", img: F("banana") },
  { id: "soda", label: "Add a soda for energy", img: F("soda") },
];

export function LeeTask({ condition, onDone }: P) {
  return (
    <TaskFrame<string[]>
      id="E5"
      kc="context_tradeoff"
      condition={condition}
      portrait={ART.lee}
      who="Lee, lunch at 12, soccer practice 5–7"
      scenario={
        <>
          Lee&rsquo;s lunch is two fists of pasta with tomato sauce, nothing else. A teammate says: <em>&ldquo;Cut the carbs before practice — they make you slow.&rdquo;</em>
        </>
      }
      prompt="Choose up to three changes for Lee's day."
      grade={(c) => {
        const keep = !c.includes("salad") && !c.includes("half");
        const prot = c.includes("chicken");
        const fiber = c.includes("broccoli");
        const soda = c.includes("soda");
        return {
          correct: keep && prot && fiber && !soda,
          headline: keep && prot ? "Lee keeps the fuel and adds what was missing" : "Lee's practice will be harder than it needs to be",
          lines: [
            { tone: keep ? "ok" : "wrong", text: keep ? "You kept the pasta: carbohydrate is the fuel for a two-hour practice. The teammate's advice is wrong here." : "Cutting the pasta takes away the fuel for a two-hour practice." },
            { tone: prot ? "ok" : "wrong", text: prot ? "Chicken adds the protein that was missing, so lunch lasts." : "There's still no protein, so lunch won't last until 5." },
            { tone: fiber ? "ok" : "wrong", text: fiber ? "Broccoli adds fiber and volume." : "Still no vegetables or fiber." },
            ...(c.includes("banana") ? [{ tone: "ok" as const, text: "A banana about an hour before practice tops up the small carbohydrate store." }] : []),
            ...(soda ? [{ tone: "wrong" as const, text: "A soda is fast sugar that fades quickly — not the missing piece." }] : []),
          ],
        };
      }}
      explain={false}
      hint="Is the teammate's advice right before a two-hour practice? Think about what the lunch is missing, rather than what to remove."
      solution={<>Keep the pasta, add a palm of chicken and a fist of broccoli. A banana around 4 pm also helps. Don&rsquo;t cut the pasta or add a soda.</>}
      why="Before a long, hard practice, carbohydrate is the fuel — and the body only stores a small amount — so the teammate's advice is wrong here. What the lunch is missing is protein and fiber, which make it last. Adding what's missing beats removing what's useful; a light snack like a banana about an hour before practice tops it up."
      points={[
        { id: "fuel", text: "Carbohydrate fuels practice, so keep the pasta" },
        { id: "missing", text: "What's missing is protein and fiber — add them" },
        { id: "advice", text: "Advice can be right in general but wrong for this situation" },
      ]}
      onDone={onDone}
    >
      {(api) => <LeePlate api={api} />}
    </TaskFrame>
  );
}

function LeePlate({ api }: { api: TaskApi<string[]> }) {
  const [c, setC] = useState<string[]>([]);
  const toggle = (id: string) => {
    let n = c.includes(id) ? c.filter((x) => x !== id) : c.length < 3 ? [...c, id] : c;
    if (id === "salad" && !c.includes("salad")) n = n.filter((x) => x !== "half");
    if (id === "half" && !c.includes("half")) n = n.filter((x) => x !== "salad");
    setC(n);
    api.set(n, n.length > 0);
  };
  const pasta = c.includes("salad") ? 0 : c.includes("half") ? 1 : 2;
  const items = [
    ...Array.from({ length: pasta }).map((_, i) => ({ key: `p${i}`, img: F("pasta"), scale: 1.05 })),
    ...(c.includes("salad") ? [{ key: "salad", img: F("creamy-salad"), scale: 1.3 }] : []),
    ...(c.includes("chicken") ? [{ key: "chicken", img: F("chicken"), scale: 1 }] : []),
    ...(c.includes("broccoli") ? [{ key: "broccoli", img: F("broccoli"), scale: 0.9 }] : []),
    ...(c.includes("soda") ? [{ key: "soda", img: F("soda"), scale: 0.7 }] : []),
  ];
  return (
    <div className="grid items-center gap-6 md:grid-cols-[1fr_1fr]">
      <div className="relative">
        <PlateScene items={items} size={320} label="Lee's lunch" />
        <AnimatePresence>
          {c.includes("banana") && (
            <motion.div initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 60, opacity: 0 }} className="absolute -right-2 top-0 flex flex-col items-center rounded-2xl bg-cream-2 p-2">
              <img src={F("banana")} alt="" className="illus h-14 w-14" />
              <span className="text-[11px] font-semibold">4 pm</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {LEE_OPTS.map((o) => {
          const on = c.includes(o.id);
          return (
            <motion.button
              key={o.id}
              whileTap={{ scale: 0.96 }}
              disabled={api.locked || (!on && c.length >= 3)}
              onClick={() => toggle(o.id)}
              aria-pressed={on}
              className={`flex items-center gap-2 rounded-2xl border-2 bg-tray p-2 text-left text-[13.5px] font-semibold leading-tight transition-[border-color,opacity] ${on ? "border-ink bg-cream-2" : "border-line hover:border-ink/40"} disabled:opacity-50`}
            >
              <img src={o.img} alt="" className="illus h-11 w-11 shrink-0 object-contain" />
              {o.label}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
