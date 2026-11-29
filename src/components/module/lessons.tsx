"use client";

import { motion } from "framer-motion";
import type { Condition } from "@/lib/session";
import { AutoDone, Chain, Note, Term } from "./kit";
import type { Slide } from "./kit";
import { HandCards } from "./activities";
import { FourBuckets, MultiRoleList, SameBucketPairs, Sources, SRC, ThreeParts } from "./v2";
import { HiddenPlates } from "./v3";
import { AbsorptionLab, FuelCurve, MacroExplorer, MicroCards, StorageSort, StorageTakeaways } from "./teach";
import { CalorieCompare, ClaimCards, DaySimulator, FatSort, SRC2, Takeaways } from "./teach2";
import { BodyJourney } from "../v5/learn5";
import { AlexProteinTask, ExamBreakfastTask, PackTask } from "../v5/tasks1";
import { LeeTask, MayaIronTask, RileyTask } from "../v5/tasks2";
import { PlanDayTask } from "../v5/tasks3";
import { LabelPractice, MayaPractice, PartnersPractice, PortionsPractice, SupplementsLesson, VitCPractice, WaterLesson } from "../v5/practice5";

/*
  v5 module: five big ideas. Each idea = Learn (illustrated, hands-on scenes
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

export const CHAPTERS = ["1 · How food becomes you", "2 · What your body uses and keeps", "3 · Absorption partners", "4 · Calories vs nutrients", "5 · Real life", "Take it with you"];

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
  /* ───────── Big idea 1 ───────── */
  {
    id: "i1-fuel",
    chapter: 0,
    short: "How food becomes you",
    title: "How food becomes you",
    minutes: 8,
    slides: [
      {
        title: "Four buckets of food",
        wide: true,
        gate: "Open all four buckets to continue",
        body: (
          <>
            <Note>
              Big idea 1: <em>what&rsquo;s in your food, and what happens to it after you eat it.</em>
            </Note>
            <p>
              Carbohydrate, protein and fat are the <strong>macronutrients</strong> — you eat them in large amounts, and all three give you energy. Fiber comes with plant
              foods and plays its own role. Hover over the foods in each bucket, guess what they share, then open the bucket.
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
        title: "Many foods play more than one role",
        body: (
          <>
            <p>
              Some foods sit in several buckets at once. Black beans are carbohydrate, protein <em>and</em> fiber. Milk brings carbohydrate and protein. Salmon brings
              protein and fat. Peanut butter is shelved with protein foods, but most of its energy is fat.
            </p>
            <Note>The question isn&rsquo;t &ldquo;is this a protein?&rdquo; but &ldquo;which roles does it play, and how much?&rdquo;</Note>
          </>
        ),
        visual: (
          <div data-coach="roles" className="w-full">
            <MultiRoleList />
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
              <strong>9</strong>. That&rsquo;s why a tablespoon of olive oil (120 kcal) has more energy than two whole cups of spinach (14 kcal).
            </p>
            <Note>
              <strong>Worked example:</strong> a granola bar with 29 g carbohydrate, 4 g protein and 7 g fat → 29 × 4 + 4 × 4 + 7 × 9 = 116 + 16 + 63 ≈ 195 kcal.
            </Note>
            <Sources items={[SRC.carbs, SRC.protein, SRC.fats, SRC.fiber]} />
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
        title: "Read the energy off a label",
        top: true,
        gate: "Get all three rows right",
        body: (
          <>
            <p>Labels list grams of each macronutrient. Multiply by its kcal per gram and add them up — that&rsquo;s the energy.</p>
            <Note>
              Watch which number dominates. A few grams of fat can be most of the energy, because each gram brings more than twice as much as carbohydrate or protein.
            </Note>
          </>
        ),
        visual: (done) => (
          <div data-coach="label" className="w-full">
            <LabelPractice onDone={done} />
          </div>
        ),
      },
      {
        title: "Follow one spoonful",
        wide: true,
        gate: "Guess, then visit all four stops",
        body: (
          <>
            <p>A bite of food takes a day or more to travel through you. Where it waits, and for how long, decides how long a meal keeps you going.</p>
            <Term word="Digestion speed">
              Protein, fat and fiber make food wait longer in your stomach. Sugar and refined starch move on quickly — so their energy arrives fast and runs out fast.
            </Term>
          </>
        ),
        visual: (done) => (
          <div data-coach="journey" className="w-full">
            <BodyJourney onDone={done} />
          </div>
        ),
      },
      {
        title: "Fast fuel, slow fuel",
        top: true,
        gate: "Guess, then compare two curves",
        body: (
          <>
            <p>Here is what digestion speed means for your energy. Each line is a snack&rsquo;s energy over the three hours after you eat it.</p>
            <Note>
              A steep line shoots up and drops. A flatter line lasts. The difference is what comes <em>with</em> the carbohydrate: protein, fat and fiber.
            </Note>
          </>
        ),
        visual: (done) => (
          <div data-coach="fuel" className="w-full">
            <FuelCurve onDone={done} />
          </div>
        ),
      },
    ],
    tryTitle: "Sort the pantry, then build an exam breakfast",
    Try: ({ condition, onDone }) => (
      <Chain
        onDone={onDone}
        steps={[
          (d) => <PackTask condition={condition} onDone={d} />,
          (d) => <ExamBreakfastTask condition={condition} onDone={d} />,
        ]}
      />
    ),
  },

  /* ───────── Big idea 2 ───────── */
  {
    id: "i2-keep",
    chapter: 1,
    short: "What your body uses and keeps",
    title: "What your body uses and keeps",
    minutes: 7,
    slides: [
      {
        title: "Your body burns energy all day",
        top: true,
        gate: "Turn over all three cards",
        body: (
          <>
            <Note>
              Big idea 2: <em>how your body spends energy, and which nutrients it can save for later.</em>
            </Note>
            <p>Your body uses energy all day, not only during exercise. Dietitians describe it in three parts. Tap each card — which do you think is biggest?</p>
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
        title: "Needs change from day to day",
        wide: true,
        gate: "Build Maya's Tuesday correctly",
        body: (
          <p>
            The three parts don&rsquo;t all change. Basal metabolism stays about the same every day; what changes most is <strong>purposeful exercise</strong>. Try it.
          </p>
        ),
        visual: (done) => (
          <div data-coach="maya" className="w-full">
            <MayaPractice onDone={done} />
          </div>
        ),
      },
      {
        title: "Keep it, or use it and lose it?",
        top: true,
        gate: "Sort all eight cards, then check",
        body: (
          <>
            <p>Your body saves some nutrients for later, and not others. That changes how often you need them. Go with your gut on each card.</p>
            <Term word="Water-soluble vs fat-soluble">
              Water-soluble vitamins (B vitamins, C) dissolve in water, so extra leaves in urine. Fat-soluble vitamins (A, D, E, K) dissolve in fat and are stored.
            </Term>
            <Sources items={[SRC2.vitamins, SRC.protein]} />
          </>
        ),
        visual: (done) => (
          <div data-coach="storage" className="w-full">
            <StorageSort onDone={done} />
          </div>
        ),
      },
      {
        title: "Once a week isn't enough",
        wide: true,
        gate: "Cover Sam's whole week",
        body: (
          <p>
            Vitamin C is water-soluble: your body uses what it needs and flushes most of the rest within a day or so. Plan Sam&rsquo;s week, then watch the level.
          </p>
        ),
        visual: (done) => (
          <div data-coach="vitc" className="w-full">
            <VitCPractice onDone={done} />
          </div>
        ),
      },
      {
        title: "So what does that mean for your plate?",
        body: (
          <>
            <p>What your body doesn&rsquo;t store, you need often. What it does store, you can go a while without — and a big dose of it can build up.</p>
            <Note tone="warn">Supplements are a separate question. Talk to a doctor or Registered Dietitian before taking high doses of anything.</Note>
          </>
        ),
        visual: (
          <div data-coach="keep" className="w-full">
            <StorageTakeaways />
          </div>
        ),
      },
    ],
    tryTitle: "Spread Alex's protein",
    Try: ({ condition, onDone }) => (
      <Chain onDone={onDone} steps={[(d) => <AlexProteinTask condition={condition} onDone={d} />]} />
    ),
  },

  /* ───────── Big idea 3 ───────── */
  {
    id: "i3-partners",
    chapter: 2,
    short: "Absorption partners",
    title: "Absorption partners",
    minutes: 6,
    slides: [
      {
        title: "Three nutrients students often run low on",
        top: true,
        gate: "Tap all three cards",
        body: (
          <>
            <Note>
              Big idea 3: <em>eating a nutrient isn&rsquo;t the same as absorbing it.</em> What you eat with it can help or block.
            </Note>
            <p>Tap each card. Each one has a surprise.</p>
            <Sources items={[SRC2.iron, SRC2.spinach, SRC2.winter]} />
          </>
        ),
        visual: (done) => (
          <div data-coach="micros" className="w-full">
            <MicroCards onDone={done} />
          </div>
        ),
      },
      {
        title: "The absorption lab",
        wide: true,
        gate: "Try at least three changes",
        body: (
          <>
            <p>A lentil-and-rice plate has plant iron and a little calcium. Add things and watch how much your body actually takes in.</p>
            <Note>Try adding tea, then move it to between meals. Try spinach. Which add-on surprised you?</Note>
            <Sources items={[SRC2.ironHP, SRC2.calcium]} />
          </>
        ),
        visual: (done) => (
          <div data-coach="lab" className="w-full">
            <AbsorptionLab onDone={done} />
          </div>
        ),
      },
      {
        title: "Four pairings worth remembering",
        body: (
          <>
            <p>
              Vitamins A, D, E and K dissolve in fat: a salad with a little olive-oil dressing lets you absorb more of the vitamin A in carrots and greens than the same salad
              with no fat.
            </p>
            <Term word="Absorption partners">Vitamin C + plant iron. Vitamin D + calcium. A little fat + vitamins A, D, E, K. And one to keep apart: tea or coffee with an iron-rich meal.</Term>
            <Sources items={[SRC2.vitd, SRC.fats]} />
          </>
        ),
        visual: (
          <div data-coach="partners" className="grid w-full grid-cols-2 gap-2.5">
            {[
              { a: "/food/bell-pepper.webp", b: "/food/lentils.webp", t: "Vitamin C + plant iron", ok: true },
              { a: "/food/salmon.webp", b: "/food/milk.webp", t: "Vitamin D + calcium", ok: true },
              { a: "/food/olive-oil.webp", b: "/food/carrot.webp", t: "A little fat + vitamin A", ok: true },
              { a: "/food/tea.webp", b: "/food/lentil-soup.webp", t: "Tea with an iron-rich meal", ok: false },
            ].map((p, i) => (
              <motion.div key={p.t} initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.12 }} className={`rounded-[22px] p-3 text-center ${p.ok ? "bg-ok-tint" : "bg-wrong-tint"}`}>
                <div className="flex items-center justify-center gap-1">
                  <motion.img src={p.a} alt="" className="illus h-14 w-14 object-contain" animate={{ x: p.ok ? [0, 6, 0] : [0, -6, 0] }} transition={{ repeat: Infinity, duration: 2.4 }} />
                  <span className="font-display text-[22px] font-bold">{p.ok ? "+" : "×"}</span>
                  <motion.img src={p.b} alt="" className="illus h-14 w-14 object-contain" animate={{ x: p.ok ? [0, -6, 0] : [0, 6, 0] }} transition={{ repeat: Infinity, duration: 2.4 }} />
                </div>
                <p className="mt-1 text-[13px] font-semibold leading-tight">{p.t}</p>
              </motion.div>
            ))}
          </div>
        ),
      },
      {
        title: "Your turn: find the partner",
        wide: true,
        gate: "Pair all three plates",
        body: <p>Each plate has a nutrient your body won&rsquo;t make the most of on its own. Give it the partner that helps.</p>,
        visual: (done) => (
          <div data-coach="pairs-practice" className="w-full">
            <PartnersPractice onDone={done} />
          </div>
        ),
      },
    ],
    tryTitle: "Fix Maya's lunch",
    Try: ({ condition, onDone }) => (
      <Chain onDone={onDone} steps={[(d) => <MayaIronTask condition={condition} onDone={d} />]} />
    ),
  },

  /* ───────── Big idea 4 ───────── */
  {
    id: "i4-calories",
    chapter: 3,
    short: "Calories vs nutrients",
    title: "Calories vs nutrients",
    minutes: 7,
    slides: [
      {
        title: "Same calories, different food",
        top: true,
        gate: "Compare both pairs",
        body: (
          <>
            <Note>
              Big idea 4: <em>calories tell you how much energy, not what comes with it.</em>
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
            <Term word="Unsaturated vs saturated">Unsaturated fats (oils, nuts, fish, avocado) are linked with better heart health. Saturated fats (butter, fatty meat, cheese) are better kept smaller.</Term>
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
        title: "Size three servings",
        wide: true,
        gate: "Size all three right",
        body: <p>Now use the hand guide. Count the hand units, then turn them into an amount.</p>,
        visual: (done) => (
          <div data-coach="portions" className="w-full">
            <PortionsPractice onDone={done} />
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
    id: "i5-life",
    chapter: 4,
    short: "Real life",
    title: "Real life",
    minutes: 7,
    slides: [
      {
        title: "Timing: what's coming next?",
        wide: true,
        gate: "Clear the warnings, or make six changes",
        body: (
          <>
            <Note>
              Big idea 5: <em>what helps depends on your day</em> — when you last ate, and what&rsquo;s coming next.
            </Note>
            <p>
              Many people do well eating about every 4 hours. Jamie has class 9–12 and 1–4, soccer 5–7, and bed at 11 — and right now skips breakfast and eats a huge late
              dinner. Drag, add and resize meals and watch the energy line.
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
        title: "Water: how much, when, and how to tell",
        top: true,
        gate: "Try the color check and open three foods",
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
            <Sources items={[SRC.fdc, SRC2.iron, SRC2.calcium, SRC2.vitd, SRC2.vitamins, SRC.portions, SRC.timing]} />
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
