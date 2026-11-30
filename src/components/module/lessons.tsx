"use client";

import { motion } from "framer-motion";
import type { Condition } from "@/lib/session";
import { AutoDone, Chain, Note, Term } from "./kit";
import type { Slide } from "./kit";
import { HandCards } from "./activities";
import { FourBuckets, SameBucketPairs, Sources, SRC, ThreeParts } from "./v2";
import { HiddenPlates } from "./v3";
import { MacroExplorer } from "./teach";
import { CalorieCompare, ClaimCards, DaySimulator, FatSort, SRC2, Takeaways } from "./teach2";
import { BodyJourney } from "../v5/learn5";
import { AlexProteinTask, ExamBreakfastTask } from "../v5/tasks1";
import { LeeTask, RileyTask } from "../v5/tasks2";
import { PlanDayTask } from "../v5/tasks3";
import { SupplementsLesson, WaterLesson } from "../v5/practice5";
import { FiberVolume, KeepOrUse, NutrientShelf, ProteinSpread, SlowLab } from "../v7/learn7";
import { P1Label, P2Pairs, P3Maya, P4Portions, T1Pantry } from "../v7/items7";

/*
  v7 module: five big ideas (INSIDE · LAST · NEED · PLATE · LIVE).
  Each idea: 2–4 teaching slides + one scored practice (P1–P5) inside the
  slides, then one scored task (T1–T5). All ten scored items run through
  TaskFrame (two tries; Version B explains before feedback).
  (older notes) v5 module: five big ideas. Each idea = Learn (illustrated, hands-on scenes
  that teach) → Try (two or three tasks built with real food: drag, build,
  plan, then watch what happens).
  Learn slides carry most of the teaching, with practice that both versions
  do the same way (check → fix → check again).
  A/B: the seven Try tasks run through TaskFrame. Both versions must fix a
  wrong answer until it works; Version B also writes one sentence explaining
  its first choice before ANY feedback, then ticks which key points it made.
  Feedback, content and Bo are identical.
  Food values: approximate USDA FoodData Central figures for usual servings.
*/

export interface Lesson {
  id: string;
  chapter: number;
  title: string;
  short: string;
  minutes: number;
  slides: Slide[];
  Try: (p: { condition: Condition; onDone: () => void }) => React.ReactNode;
  tryTitle: string;
}

export const CHAPTERS = ["1 · What's in your food", "2 · What makes a meal last", "3 · What your body needs", "4 · How much is on the plate", "5 · Real life", "Take it with you"];

function Pair({ a, b, label }: { a: { img: string; t: string; v: string }; b: { img: string; t: string; v: string }; label: string }) {
  return (
    <div className="w-full">
      <p className="mb-3 text-center text-[13px] font-semibold text-muted">{label}</p>
      <div className="grid grid-cols-2 gap-3">
        {[a, b].map((x, i) => (
          <motion.div key={x.t} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.15 }} className="rounded-[24px] bg-cream-2 p-4 text-center">
            <motion.img src={x.img} alt="" className="illus mx-auto h-28 w-28 object-contain" whileHover={{ rotate: -6, scale: 1.08 }} />
            <p className="mt-2 text-[14px] font-semibold leading-tight">{x.t}</p>
            <p className="font-display mt-1 text-[30px] font-extrabold">{x.v}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export const LESSONS: Lesson[] = [
  /* ───────── Big idea 1 · INSIDE ───────── */
  {
    id: "i1-inside",
    chapter: 0,
    short: "What's in your food",
    title: "What's in your food",
    minutes: 6,
    slides: [
      {
        title: "Four buckets, many roles",
        wide: true,
        gate: "Open all four buckets to continue",
        body: (
          <>
            <Note>
              Big idea 1: <em>know what&rsquo;s inside a meal.</em> Every later idea asks &ldquo;what does this meal have, and what&rsquo;s missing?&rdquo;
            </Note>
            <p>
              Carbohydrate, protein and fat are the <strong>macronutrients</strong>: you eat them in large amounts, and all three give you energy. Fiber comes with plant
              foods. Most foods sit in <strong>more than one</strong> bucket: black beans are carbohydrate, protein and fiber; milk is carbohydrate, protein and fat.
            </p>
          </>
        ),
        visual: (done) => (
          <div data-coach="buckets" className="w-full">
            <FourBuckets onDone={done} />
          </div>
        ),
      },
      {
        title: "Same grams, different energy",
        top: true,
        gate: "Open all four to continue",
        body: (
          <>
            <p>
              A <strong>calorie (kcal)</strong> is a unit of food energy. Carbohydrate and protein give about <strong>4 kcal per gram</strong>; fat gives about{" "}
              <strong>9</strong>.
            </p>
            <Note>
              <strong>Worked example:</strong> a granola bar with 29 g carbohydrate, 4 g protein and 7 g fat → 29 × 4 + 4 × 4 + 7 × 9 = 116 + 16 + 63 ≈ 195 kcal.
            </Note>
            <Sources items={[SRC.carbs, SRC.protein, SRC.fats]} />
          </>
        ),
        visual: (done) => (
          <div data-coach="macros" className="grid w-full gap-5">
            <MacroExplorer onDone={done} />
            <Pair label="Energy per portion" a={{ img: "/food/olive-oil.webp", t: "Olive oil, 1 tbsp", v: "120 kcal" }} b={{ img: "/food/spinach.webp", t: "Spinach, 2 cups", v: "14 kcal" }} />
          </div>
        ),
      },
      {
        title: "Small amounts, big jobs",
        wide: true,
        gate: "Open four jars to continue",
        body: (
          <>
            <p>
              Vitamins, minerals and a few other nutrients come in tiny amounts but do big jobs. Each jar shows <strong>what it does</strong>,{" "}
              <strong>which foods have it</strong>, and whether your body <strong>stores</strong> it.
            </p>
            <Sources items={[SRC2.vitamins, SRC2.satfat, SRC2.iron, SRC2.vitd, SRC2.creatine]} />
          </>
        ),
        visual: (done) => (
          <div data-coach="shelf" className="w-full">
            <NutrientShelf onDone={done} />
          </div>
        ),
      },
      {
        title: "Your turn: read a label",
        wide: true,
        gate: "Finish the practice to continue",
        body: <p>Labels list grams of each macronutrient. Multiply by its kcal per gram and add them up. Watch which number ends up biggest.</p>,
        visual: (done) => (
          <div data-coach="p1" className="w-full">
            <P1Label onDone={done} />
          </div>
        ),
      },
    ],
    tryTitle: "Pack Jamie's shelf",
    Try: ({ condition, onDone }) => <Chain onDone={onDone} steps={[(d) => <T1Pantry condition={condition} onDone={d} />]} />,
  },

  /* ───────── Big idea 2 · LAST ───────── */
  {
    id: "i2-last",
    chapter: 1,
    short: "What makes a meal last",
    title: "What makes a meal last",
    minutes: 6,
    slides: [
      {
        title: "Follow one spoonful",
        wide: true,
        gate: "Guess, then visit all four stops",
        body: (
          <>
            <Note>
              Big idea 2: <em>how fast a meal&rsquo;s sugar reaches your blood decides how long its energy lasts.</em>
            </Note>
            <p>A bite of food takes a day or more to travel through you. Where it waits, and for how long, decides how long a meal keeps you going.</p>
          </>
        ),
        visual: (done) => (
          <div data-coach="journey" className="w-full">
            <BodyJourney onDone={done} />
          </div>
        ),
      },
      {
        title: "Slow it down",
        wide: true,
        gate: "Try at least three switches",
        body: (
          <>
            <p>
              Carbohydrate is your main fuel, so keep it. What changes is <strong>how fast</strong> its sugar reaches your blood. Fast means energy that comes quickly and
              fades quickly; slow means it lasts.
            </p>
            <Term word="Four levers">Whole instead of juiced. Whole grain instead of refined. A partner with protein, fat or fiber. Food instead of a sweet drink.</Term>
            <Sources items={[SRC.carbs, SRC.fiber]} />
          </>
        ),
        visual: (done) => (
          <div data-coach="slow" className="w-full">
            <SlowLab onDone={done} />
          </div>
        ),
      },
      {
        title: "Fiber does two jobs",
        gate: "Answer both questions to continue",
        body: (
          <>
            <p>
              <strong>Fullness:</strong> fiber takes up room and takes time to chew and digest, so the same energy fills you more.
            </p>
            <p>
              <strong>Your gut:</strong> fiber feeds the helpful bacteria in your large intestine. Beans, lentils, whole grains, fruit, vegetables and nuts all bring it.
            </p>
            <Sources items={[SRC.fiber]} />
          </>
        ),
        visual: (done) => (
          <div data-coach="fiber" className="w-full">
            <FiberVolume onDone={done} />
          </div>
        ),
      },
      {
        title: "Your turn: which one lasts?",
        wide: true,
        gate: "Finish the practice to continue",
        body: <p>Use the levers. For each pair, which keeps you going longer?</p>,
        visual: (done) => (
          <div data-coach="p2" className="w-full">
            <P2Pairs onDone={done} />
          </div>
        ),
      },
    ],
    tryTitle: "Build Jamie's exam breakfast",
    Try: ({ condition, onDone }) => <Chain onDone={onDone} steps={[(d) => <ExamBreakfastTask condition={condition} onDone={d} />]} />,
  },

  /* ───────── Big idea 3 · NEED ───────── */
  {
    id: "i3-need",
    chapter: 2,
    short: "What your body needs",
    title: "What your body needs",
    minutes: 6,
    slides: [
      {
        title: "Where your energy goes",
        top: true,
        gate: "Turn over all three cards",
        body: (
          <>
            <Note>
              Big idea 3: <em>your body uses some things right away and stores others, and its needs change with your day.</em>
            </Note>
            <p>Your body uses energy all day, not only during exercise. Dietitians describe it in three parts. Tap each card. Which do you think is biggest?</p>
            <Sources items={[SRC.weight]} />
          </>
        ),
        visual: (done) => (
          <div data-coach="parts" className="w-full">
            <ThreeParts onDone={done} />
          </div>
        ),
      },
      {
        title: "Your turn: Maya's practice day",
        wide: true,
        gate: "Finish the practice to continue",
        body: <p>Basal metabolism stays about the same every day. What changes most is purposeful exercise. Try it with Maya.</p>,
        visual: (done) => (
          <div data-coach="p3" className="w-full">
            <P3Maya onDone={done} />
          </div>
        ),
      },
      {
        title: "Protein is used, not saved",
        wide: true,
        gate: "Move the slider to spread the protein",
        body: (
          <>
            <p>
              Your body doesn&rsquo;t keep a spare protein tank. Extra protein at one meal isn&rsquo;t saved for the next one; it&rsquo;s mostly used for energy. So muscles get
              a supply after each meal that brings some.
            </p>
            <Sources items={[SRC.protein]} />
          </>
        ),
        visual: (done) => (
          <div data-coach="spread" className="w-full">
            <ProteinSpread onDone={done} />
          </div>
        ),
      },
      {
        title: "Used up, or stored?",
        top: true,
        gate: "Flip both cards",
        body: (
          <>
            <p>
              Some nutrients are stored, others aren&rsquo;t. <strong>Water-soluble</strong> vitamins (C and most B vitamins) leave in urine when there&rsquo;s extra, so you need
              them often. <strong>Fat-soluble</strong> vitamins (A, D, E, K) are stored in body fat.
            </p>
            <Note tone="warn">Talk to a doctor or Registered Dietitian before taking high doses of anything.</Note>
            <Sources items={[SRC2.vitamins, SRC2.vitd]} />
          </>
        ),
        visual: (done) => (
          <div data-coach="keep" className="w-full">
            <KeepOrUse onDone={done} />
          </div>
        ),
      },
    ],
    tryTitle: "Spread Alex's protein",
    Try: ({ condition, onDone }) => <Chain onDone={onDone} steps={[(d) => <AlexProteinTask condition={condition} onDone={d} />]} />,
  },

  /* ───────── Big idea 4 ───────── */
  {
    id: "i4-plate",
    chapter: 3,
    short: "How much is on the plate",
    title: "How much is on the plate",
    minutes: 7,
    slides: [
      {
        title: "Same calories, different food",
        top: true,
        gate: "Compare both pairs",
        body: (
          <>
            <Note>
              Big idea 4: <em>calories tell you how much energy, not what comes with it, and amounts matter.</em>
            </Note>
            <p>Two foods with the same calories can bring very different amounts of protein, fiber and vitamins — and keep you full for very different lengths of time.</p>
            <Sources items={[SRC.fdc]} />
          </>
        ),
        visual: (done) => (
          <div data-coach="calories" className="w-full">
            <CalorieCompare onDone={done} />
          </div>
        ),
      },
      {
        title: "Same shelf, very different food",
        body: (
          <>
            <p>Foods that sit side by side in the store can be very different inside. For each pair, guess which has more, then check the number.</p>
            <Note>The name and the shelf don&rsquo;t tell you everything; one portion&rsquo;s numbers do.</Note>
          </>
        ),
        visual: (
          <div data-coach="pairs" className="w-full">
            <SameBucketPairs />
          </div>
        ),
      },
      {
        title: "Not all fat is the same",
        top: true,
        gate: "Sort all seven foods, then check",
        body: (
          <>
            <p>Fat isn&rsquo;t the enemy — you need it. But there are two main kinds. A quick test: is it liquid or solid at room temperature?</p>
            <Term word="Unsaturated vs saturated">Unsaturated fats (most oils, nuts, fish, avocado) are linked with better heart health. Saturated fats (butter, fatty meat, cheese, and coconut oil, the exception among oils) are better kept smaller.</Term>
            <Sources items={[SRC2.satfat]} />
          </>
        ),
        visual: (done) => (
          <div data-coach="fats" className="w-full">
            <FatSort onDone={done} />
          </div>
        ),
      },
      {
        title: "Your hand is a measuring tool",
        gate: "Open all four hand cards",
        body: (
          <>
            <p>In a dining hall there&rsquo;s no label, but your hand is always with you. These are rough references for sizing a plate, not how much you should eat.</p>
            <p className="text-[15px] text-muted">Hand sizes differ. Compare your fist with a measuring cup once, so you know what yours means.</p>
            <Sources items={[SRC.portions]} />
          </>
        ),
        visual: (done) => (
          <div data-coach="hands" className="w-full">
            <HandCards onDone={done} />
          </div>
        ),
      },
      {
        title: "Your turn: size three servings",
        wide: true,
        gate: "Finish the practice to continue",
        body: <p>Now use the hand guide. Count the hand units, then turn them into an amount.</p>,
        visual: (done) => (
          <div data-coach="portions" className="w-full">
            <P4Portions onDone={done} />
          </div>
        ),
      },
      {
        title: "Two plates that look the same",
        body: (
          <>
            <p>Plate B was stir-fried in about 2 tablespoons of oil. It looks almost the same as plate A, but carries about 60% more energy.</p>
            <Note>Oil, creamy sauces, dressings and sweet drinks are small in size and big in energy. When you size a plate, ask what it was cooked in or topped with.</Note>
          </>
        ),
        visual: (
          <div data-coach="plates" className="w-full">
            <HiddenPlates />
          </div>
        ),
      },
    ],
    tryTitle: "Lighten Riley's lunch",
    Try: ({ condition, onDone }) => (
      <Chain onDone={onDone} steps={[(d) => <RileyTask condition={condition} onDone={d} />]} />
    ),
  },

  /* ───────── Big idea 5 ───────── */
  {
    id: "i5-live",
    chapter: 4,
    short: "Real life",
    title: "Real life",
    minutes: 7,
    slides: [
      {
        title: "Timing: what's coming next?",
        wide: true,
        gate: "Clear the warnings, or try six changes",
        body: (
          <>
            <Note>
              Big idea 5: <em>what helps depends on your day</em> — when you last ate, and what&rsquo;s coming next.
            </Note>
            <p>
              Many people do well eating about every 4 hours. Jamie has class 9–12 and 1–4, soccer 5–7, and bed at 11 — and right now skips breakfast and eats a huge late
              dinner. Add, move and resize meals and watch the energy line and Jamie.
            </p>
            <Sources items={[SRC.timing, SRC.breakfast]} />
          </>
        ),
        visual: (done) => (
          <div data-coach="sim" className="w-full">
            <DaySimulator onDone={done} />
          </div>
        ),
      },
      {
        title: "Water: how much, and when",
        top: true,
        gate: "Switch on two things and open three foods",
        body: (
          <>
            <p>
              Water needs differ a lot from person to person and day to day — heat, sweat and activity all raise them. A general reference for adults is about{" "}
              <strong>2.7 liters a day for women and 3.7 for men</strong>, counting the water in food and all drinks.
            </p>
            <Term word="On a practice day">
              Drink some water in the couple of hours before, sip during, and drink after to replace what you sweated. Spread it through the day instead of chugging it at
              night.
            </Term>
            <Sources items={[SRC2.water, SRC2.waterNASEM]} />
          </>
        ),
        visual: (done) => (
          <div data-coach="water" className="w-full">
            <WaterLesson onDone={done} />
          </div>
        ),
      },
      {
        title: "Supplements: food first",
        top: true,
        gate: "Flip at least four cards",
        body: (
          <>
            <p>
              Supplements can fill a <em>specific</em> gap — but they don&rsquo;t replace meals, vegetables or sleep. Most students who eat a varied diet don&rsquo;t need any.
            </p>
            <Note tone="warn">This module doesn&rsquo;t recommend any supplement or dose. If you think you need one, ask a doctor or a Registered Dietitian.</Note>
            <Sources items={[SRC2.vitamins, SRC2.exercise, SRC2.vitd]} />
          </>
        ),
        visual: (done) => (
          <div data-coach="supps" className="w-full">
            <SupplementsLesson onDone={done} />
          </div>
        ),
      },
      {
        title: "Heard on campus",
        top: true,
        gate: "Judge all four claims",
        body: (
          <>
            <p>Real life also means advice from friends, coaches and the internet. Use what you&rsquo;ve learned to judge each claim.</p>
            <Note tone="warn">This module doesn&rsquo;t recommend any supplement or dose. For that, ask a doctor or a Registered Dietitian.</Note>
            <Sources items={[SRC2.creatine, SRC2.exercise]} />
          </>
        ),
        visual: (done) => (
          <div data-coach="claims" className="w-full">
            <ClaimCards onDone={done} />
          </div>
        ),
      },
    ],
    tryTitle: "Plan Jamie's whole day, then help Lee",
    Try: ({ condition, onDone }) => (
      <Chain
        onDone={onDone}
        steps={[
          (d) => <PlanDayTask condition={condition} onDone={d} />,
          (d) => <LeeTask condition={condition} onDone={d} />,
        ]}
      />
    ),
  },

  /* ───────── Wrap-up ───────── */
  {
    id: "w-wrap",
    chapter: 5,
    short: "Five ideas to keep",
    title: "Five ideas to keep",
    minutes: 1,
    slides: [
      {
        title: "Take these with you",
        top: true,
        body: (
          <>
            <p>Tap any idea to see it again. The nutrient guide stays open to you in the corner.</p>
            <Note>This is general nutrition education, not individual medical or dietary advice. Personal needs differ. A Registered Dietitian can give you individual guidance.</Note>
            <Sources items={[SRC.fdc, SRC2.vitamins, SRC2.vitd, SRC.protein, SRC.portions, SRC.timing, SRC2.water]} />
          </>
        ),
        visual: (
          <div data-coach="ideas" className="w-full">
            <Takeaways />
          </div>
        ),
      },
    ],
    tryTitle: "You're ready for the post-check",
    Try: ({ onDone }) => (
      <AutoDone onDone={onDone}>
        <p className="rounded-[24px] bg-tray p-6 text-[17px] leading-relaxed">That&rsquo;s the whole module. The post-check works like the pre-check: a few short questions, no feedback until the end.</p>
      </AutoDone>
    ),
  },
];
