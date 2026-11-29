"use client";

import type { Condition } from "@/lib/session";
import { AutoDone, Note, Term, Sequence } from "./kit";
import type { Slide } from "./kit";
import { HandCards } from "./activities";
import { Sources, SRC } from "./v2";
import { DayProtein, ExplainedTask, FadedBowl, HiddenPlates, Meal, PracticeChain, Scenario } from "./v3";
import { AbsorptionLab, DigestionJourney, FuelCurve, MacroExplorer, MicroCards, StorageSort, StorageTakeaways } from "./teach";
import { CalorieCompare, ClaimCards, DaySimulator, FatSort, SRC2, Takeaways } from "./teach2";

/*
  v4 module: five big ideas, about 30 minutes. Each idea follows the same arc:
  explore or guess first → a short explanation tied to what you just saw →
  practice with feedback on every option → one main task (E1–E5).
  The five main tasks are the only place the two versions differ: Version B
  writes why before any feedback, then ticks which key points it made.
  Difficulty rises across the module: E1 asks about one meal, E5 asks you to
  weigh a friend's advice against the situation.
  Food values: approximate USDA FoodData Central figures for one usual serving.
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

export const CHAPTERS = ["1 · How food becomes you", "2 · What your body keeps", "3 · Absorption partners", "4 · Calories vs nutrients", "5 · Real life", "Take it with you"];

const OPT = (...t: string[]) => t.map((text, i) => ({ id: "abcd"[i], text }));

export const LESSONS: Lesson[] = [
  /* ───────── Big idea 1 ───────── */
  {
    id: "i1-fuel",
    chapter: 0,
    short: "How food becomes you",
    title: "How food becomes you",
    minutes: 6,
    slides: [
      {
        title: "Four things on every plate",
        top: true,
        gate: "Open all four to continue",
        body: (
          <>
            <Note>
              Big idea 1: <em>what happens to food after you eat it</em> — and why some meals last longer than others.
            </Note>
            <p>
              Almost everything you eat is a mix of four things. Your body breaks each one into smaller pieces it can use. Open each one and look at two numbers: the energy
              per gram, and how fast it turns into usable energy.
            </p>
            <Sources items={[SRC.carbs, SRC.protein, SRC.fats, SRC.fiber]} />
          </>
        ),
        visual: (done) => (
          <div data-coach="macros" className="w-full">
            <MacroExplorer onDone={done} />
          </div>
        ),
      },
      {
        title: "Follow one bite",
        top: true,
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
            <DigestionJourney onDone={done} />
          </div>
        ),
      },
      {
        title: "Fast fuel, slow fuel",
        top: true,
        gate: "Guess, then compare two curves",
        body: (
          <>
            <p>Here is what that means for your energy. Each line is a snack&rsquo;s energy over the three hours after you eat it.</p>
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
    tryTitle: "Pick breakfasts that last",
    Try: ({ condition, onDone }) => (
      <Sequence
        onDone={onDone}
        first={(done) => (
          <PracticeChain
            onDone={done}
            items={[
              {
                id: "i1-smoothie",
                kc: "digestion_speed",
                prompt: "At 8 am you can have a fruit smoothie, or a whole apple with a cup of Greek yogurt. Which keeps you full longer through a 10 am class?",
                options: OPT("The smoothie — it has more fruit", "About the same — it's the same kind of food", "The apple with yogurt", "Neither will last past 9"),
                correct: "c",
                hints: { a: "More fruit is more sugar. What slows sugar down?", b: "Think about what blending does to the fruit, and what the yogurt adds.", d: "One of these brings protein and intact fiber — both slow digestion." },
                explain: "Blending breaks up the fruit's fiber, so the sugar arrives fast. A whole apple keeps its fiber, and the yogurt adds protein, so it digests slowly and lasts.",
              },
              {
                id: "i1-oil",
                kc: "digestion_speed",
                prompt: "Two tablespoons of olive oil hold about 28 g of fat. A cup of cooked rice holds about 45 g of carbohydrate. Which brings more energy?",
                options: OPT("The rice — it has more grams", "The olive oil", "They're about equal", "You can't tell without a label"),
                correct: "b",
                hints: { a: "Grams aren't the whole story. How many kcal does each gram of fat give?", c: "Fat gives more than twice the energy per gram.", d: "You can work it out with kcal per gram from the first slide." },
                explain: "Fat gives 9 kcal per gram and carbohydrate 4. So 28 g × 9 ≈ 250 kcal for the oil, and 45 g × 4 ≈ 180 kcal for the rice. Small amount, lots of energy.",
              },
            ]}
          />
        )}
        second={(done) => (
          <ExplainedTask
            id="E1"
            kc="digestion_speed"
            condition={condition}
            scenario={
              <>
                <Scenario who="You, the morning of a 9 am–12 pm exam">
                  The exam runs three hours, no food allowed. You want energy that lasts until noon, not just until 10.
                </Scenario>
              </>
            }
            prompt="Which breakfast will keep you going the longest?"
            questions={[
              {
                id: "q",
                options: OPT("A large fruit smoothie", "A plain bagel with jam", "Oatmeal made with milk, with a spoon of peanut butter", "Orange juice and a granola bar"),
                correct: "c",
                feedback: {
                  a: "Mostly fruit sugar with its fiber blended up: fast energy that fades within a couple of hours.",
                  b: "Refined starch plus sugar, almost no protein, fat or fiber: a quick rise and a quick fall.",
                  c: "Oats bring fiber, milk brings protein, peanut butter brings fat — all three slow digestion, so energy lasts into late morning.",
                  d: "Juice is fast sugar and the bar adds only a little protein: likely to fade by mid-exam.",
                },
              },
            ]}
            scaffold="Think: what's in each breakfast besides carbohydrate → what slows digestion down."
            why="All four breakfasts have carbohydrate. What makes one last is what comes with it: protein, fat and fiber keep food in your stomach longer, so energy reaches your blood slowly. Oatmeal with milk and peanut butter has all three; the others are mostly fast sugar or refined starch."
            points={[
              { id: "carb", text: "All the options have carbohydrate; that isn't the difference" },
              { id: "slow", text: "Protein, fat and fiber slow digestion, so energy lasts" },
              { id: "which", text: "Oatmeal + milk + peanut butter brings all three" },
            ]}
            onDone={done}
          />
        )}
      />
    ),
  },

  /* ───────── Big idea 2 ───────── */
  {
    id: "i2-keep",
    chapter: 1,
    short: "What your body keeps",
    title: "What your body keeps",
    minutes: 5,
    slides: [
      {
        title: "Keep it, or use it and lose it?",
        top: true,
        gate: "Sort all eight cards, then check",
        body: (
          <>
            <Note>
              Big idea 2: <em>your body saves some nutrients for later, and not others.</em> That changes how often you need them.
            </Note>
            <p>Make a guess for each card. You&rsquo;ll see how your body handles each one after you check.</p>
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
        title: "So what does that mean for your plate?",
        body: (
          <>
            <p>
              Things your body doesn&rsquo;t store, you need often. Things it does store, you can go a while without — and a big dose of them can build up.
            </p>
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
    tryTitle: "Spread it out",
    Try: ({ condition, onDone }) => (
      <Sequence
        onDone={onDone}
        first={(done) => (
          <PracticeChain
            onDone={done}
            items={[
              {
                id: "i2-vitc",
                kc: "storage",
                prompt: "Taylor eats almost no fruit or vegetables during the week, but takes one big vitamin C pill every Sunday. Is Taylor covered for the week?",
                options: OPT("Yes — one big dose lasts all week", "No — most of it leaves the body within a day or so", "Yes, if the pill is at least 1000 mg", "Only if it's taken with food"),
                correct: "b",
                hints: { a: "Which jar did vitamin C go in?", c: "A bigger dose doesn't change whether the body stores it.", d: "Food doesn't turn a water-soluble vitamin into a stored one." },
                explain: "Vitamin C is water-soluble: your body uses what it needs and flushes the rest. It needs a regular supply, like fruit and vegetables most days.",
              },
              {
                id: "i2-glycogen",
                kc: "storage",
                prompt: "Jamie had a big lunch, then a 2-hour hard practice. By the last 30 minutes Jamie's legs feel empty. What's the most likely reason?",
                options: OPT("The muscles' small carbohydrate store is running low", "Jamie's fat stores are used up", "Lunch had too much protein", "Jamie needs a vitamin pill"),
                correct: "a",
                hints: { b: "Fat stores are large; even a lean athlete has plenty for one practice.", c: "Protein doesn't empty your legs; what fuels hard efforts?", d: "Vitamins don't give energy directly." },
                explain: "Carbohydrate is stored as glycogen, but the tank is small. Long, hard exercise can drain it in an hour or two — that's why athletes snack on carbohydrate before or during long sessions.",
              },
            ]}
          />
        )}
        second={(done) => (
          <ExplainedTask
            id="E2"
            kc="protein_spread"
            condition={condition}
            scenario={
              <>
                <Scenario who="Alex, lifts weights four times a week" tags={["Hungry by mid-morning"]}>
                  Alex wants to build muscle. Here&rsquo;s how Alex&rsquo;s protein is spread across a usual day.
                </Scenario>
                <DayProtein
                  meals={[
                    { time: "8:00 am", what: "Toast and coffee", g: 4 },
                    { time: "12:30 pm", what: "Bagel with cream cheese", g: 8 },
                    { time: "7:00 pm", what: "A big steak, potatoes and salad", g: 60 },
                  ]}
                />
              </>
            }
            prompt="What is the best change?"
            questions={[
              {
                id: "q",
                options: OPT("Add a protein shake after dinner", "Add protein at breakfast and lunch, like eggs or Greek yogurt in the morning and beans or chicken at lunch", "Eat an even bigger steak at dinner", "Nothing — the day's total is high enough"),
                correct: "b",
                feedback: {
                  a: "Dinner already brings 60 g. More at night piles protein where there's already plenty, and the mornings stay empty.",
                  b: "Your body doesn't keep a spare protein tank, so muscles get a steady supply when each meal brings some. It also helps the hungry mornings.",
                  c: "There's no protein store, so a bigger dinner mostly becomes energy, not extra muscle tomorrow.",
                  d: "The total looks fine, but 4 g and 8 g leave most of Alex's day with almost no protein. When matters, not only how much.",
                },
              },
            ]}
            scaffold="Think: does the body save extra protein for later → so where is it missing."
            why="Your body has no spare protein tank: extra protein from one meal isn't saved for the next. So a day with 4 g, 8 g and 60 g gives Alex's muscles a supply only once. Adding protein at breakfast and lunch spreads it out, and protein also keeps the mornings from feeling empty."
            points={[
              { id: "store", text: "The body doesn't store extra protein for later" },
              { id: "where", text: "Breakfast and lunch are where protein is missing" },
              { id: "pile", text: "More at dinner piles it where there's already plenty" },
            ]}
            onDone={done}
          />
        )}
      />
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
            <Note>
              Try adding tea, then move it to between meals. Try spinach. Which add-on surprised you?
            </Note>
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
        title: "Fat helps, too",
        body: (
          <>
            <p>
              Vitamins A, D, E and K dissolve in fat. A salad with a little olive-oil dressing lets you absorb more of the vitamin A in the carrots and greens than the same salad
              with no fat at all.
            </p>
            <Term word="Absorption partners">
              Vitamin C + plant iron. Vitamin D + calcium. A little fat + vitamins A, D, E, K. And one thing to keep apart: tea or coffee and an iron-rich meal.
            </Term>
            <Sources items={[SRC2.vitd, SRC.fats]} />
          </>
        ),
        visual: (
          <div data-coach="partners" className="grid w-full grid-cols-2 gap-2.5">
            {[
              { a: "/food/lemon.webp", b: "/food/black-beans.webp", t: "Vitamin C + plant iron", ok: true },
              { a: "/food/salmon.webp", b: "/food/milk.webp", t: "Vitamin D + calcium", ok: true },
              { a: "/food/olive-oil.webp", b: "/food/carrot.webp", t: "A little fat + vitamin A", ok: true },
              { a: "/food/tofu.webp", b: "", t: "Tea with an iron-rich meal", ok: false },
            ].map((p) => (
              <div key={p.t} className={`rounded-[20px] p-3 text-center ${p.ok ? "bg-ok-tint" : "bg-wrong-tint"}`}>
                <div className="flex items-center justify-center gap-1">
                  <img src={p.a} alt="" className="illus h-12 w-12 object-contain" />
                  <span className="text-[18px] font-bold">{p.ok ? "+" : "×"}</span>
                  {p.b ? <img src={p.b} alt="" className="illus h-12 w-12 object-contain" /> : <span className="grid h-12 w-12 place-items-center text-[26px]">🍵</span>}
                </div>
                <p className="mt-1 text-[13px] font-semibold leading-tight">{p.t}</p>
              </div>
            ))}
          </div>
        ),
      },
    ],
    tryTitle: "Find the missing partner",
    Try: ({ condition, onDone }) => (
      <Sequence
        onDone={onDone}
        first={(done) => (
          <PracticeChain
            onDone={done}
            items={[
              {
                id: "i3-calcium",
                kc: "micronutrient_source",
                prompt: "Chris is dairy-free and drinks almond milk. The carton doesn't say “fortified.” What's the best calcium move?",
                options: OPT("Eat a big spinach salad every day", "Switch to a fortified plant milk, and shake it", "Nothing — almond milk is milk", "Drink more of the same almond milk"),
                correct: "b",
                hints: { a: "How much of spinach's calcium does the body take in?", c: "Unfortified almond milk brings very little calcium.", d: "More of a low-calcium drink is still low." },
                explain: "Unfortified almond milk has very little calcium. A fortified plant milk (soy is a good pick) brings about as much as dairy milk — but the calcium settles, so shake the carton.",
              },
              {
                id: "i3-vitd",
                kc: "micronutrient_source",
                prompt: "It's January in Pittsburgh. Sam walks outside at noon every day and says, “I get my vitamin D from the sun.” Is that likely?",
                options: OPT("Yes — any daylight works", "Yes, if Sam stays out an hour", "Probably not — winter sun this far north is too weak; foods like salmon or fortified milk help", "Only on cloudy days"),
                correct: "c",
                hints: { a: "Your skin needs strong UV sunlight to make vitamin D.", b: "Time doesn't make up for weak winter sun.", d: "Clouds block even more UV." },
                explain: "At Pittsburgh's latitude, winter sun from about November to February is too weak for your skin to make much vitamin D. Foods like salmon, eggs and fortified milk help; a doctor can tell you if you need more.",
              },
            ]}
          />
        )}
        second={(done) => (
          <ExplainedTask
            id="E3"
            kc="absorption"
            condition={condition}
            scenario={
              <>
                <Scenario who="Maya, vegetarian, runs on the cross-country team" tags={["Often tired at practice"]}>
                  Maya&rsquo;s usual lunch is a big spinach salad with a cup of black tea. She thinks the spinach covers her iron.
                </Scenario>
                <Meal
                  items={[
                    { img: "/food/spinach.webp", label: "Spinach salad" },
                    { img: "/food/tomato.webp", label: "A few tomatoes" },
                  ]}
                />
                <p className="mt-2 text-[13.5px] text-muted">+ a cup of black tea with lunch</p>
              </>
            }
            prompt="Which change helps Maya get the most iron from lunch?"
            questions={[
              {
                id: "q",
                options: OPT("Double the spinach", "Add lentils or tofu and red bell pepper, and have the tea between meals", "Add a splash of milk to her tea", "Start a high-dose iron pill on her own"),
                correct: "b",
                feedback: {
                  a: "Spinach has iron, but very little of it gets absorbed. Doubling it doesn't fix that, and the tea still blocks absorption.",
                  b: "Lentils or tofu bring more plant iron, the pepper's vitamin C helps her absorb it, and moving the tea stops it from blocking.",
                  c: "Milk doesn't help iron absorption, and the tea is still at the meal.",
                  d: "Iron pills can cause harm in high doses. If she's worried about low iron, that's a question for a doctor — and food changes come first.",
                },
              },
            ]}
            scaffold="Think: how well is spinach's iron absorbed → what helps it, and what blocks it."
            why="Plant iron is harder to absorb than iron from meat, and spinach's iron is especially poorly absorbed. Vitamin C helps the body take in plant iron, and tea at the meal blocks it. So add a better plant source, pair it with vitamin C, and move the tea between meals."
            points={[
              { id: "plant", text: "Plant iron (especially spinach's) is hard to absorb" },
              { id: "vitc", text: "Vitamin C, like bell pepper, helps absorb it" },
              { id: "tea", text: "Tea at the meal blocks absorption; move it between meals" },
            ]}
            onDone={done}
          />
        )}
      />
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
            <Term word="Calorie (kcal)">A unit of energy. Every food has some. Two foods with the same calories can bring very different amounts of protein, fiber and vitamins.</Term>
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
        title: "Not all fat is the same",
        top: true,
        gate: "Sort all seven foods, then check",
        body: (
          <>
            <p>
              Fat isn&rsquo;t the enemy — you need it. But there are two main kinds. A quick test: is it liquid or solid at room temperature?
            </p>
            <Term word="Unsaturated vs saturated">
              Unsaturated fats (oils, nuts, fish, avocado) are linked with better heart health. Saturated fats (butter, fatty meat, cheese) are better kept smaller.
            </Term>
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
            <p>
              In a dining hall there&rsquo;s no label. Your hand is always with you. These are rough references for sizing a plate, not how much you should eat.
            </p>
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
    tryTitle: "Size a bowl, then make lunch lighter",
    Try: ({ condition, onDone }) => (
      <Sequence
        onDone={onDone}
        first={(done) => <FadedBowl onDone={done} />}
        second={(done) => (
          <ExplainedTask
            id="E4"
            kc="portion_adjust"
            condition={condition}
            scenario={
              <>
                <Scenario who="Riley, lunch at 12, class until 4" tags={["Wants a lighter lunch"]}>
                  Riley often feels sluggish after this lunch and wants something lighter that still lasts until class ends.
                </Scenario>
                <Meal
                  items={[
                    { img: "/food/rice.webp", label: "White rice", hand: "fist", n: 3 },
                    { img: "/food/chicken.webp", label: "Chicken", hand: "palm", n: 1 },
                    { img: "/food/oil-spoon.webp", label: "Creamy sauce", hand: "thumb", n: 3 },
                  ]}
                />
              </>
            }
            prompt="What is the best change?"
            questions={[
              {
                id: "q",
                options: OPT(
                  "Remove the rice and the chicken; keep the sauce for flavor",
                  "Halve the rice, swap the creamy sauce for olive oil and lemon or salsa, and add a fist of vegetables",
                  "Keep everything and skip breakfast to make room",
                  "Swap it all for a side salad with the same creamy sauce",
                ),
                correct: "b",
                feedback: {
                  a: "That takes away the protein and the carbohydrate that keep Riley going, and keeps the part that's most energy-dense.",
                  b: "Less of the dense parts, a better kind of fat, the protein stays, and vegetables add volume and fiber.",
                  c: "Skipping breakfast doesn't make lunch lighter, and a long morning gap makes a heavy lunch more likely.",
                  d: "A side salad is light, but three thumbs of creamy sauce keep much of the energy, and there's almost no protein.",
                },
              },
            ]}
            scaffold="Think: which parts are energy-dense → what kind of fat → what has to stay so lunch lasts."
            why="Three thumbs of creamy sauce carry a lot of energy, mostly saturated fat, in a small amount; three fists of rice is a big portion. Shrinking the rice and swapping the sauce for an unsaturated option lightens lunch without removing a role. The chicken's protein and some rice still keep Riley going until 4, and vegetables add volume."
            points={[
              { id: "amount", text: "Changes amounts instead of removing whole foods" },
              { id: "fat", text: "Swaps the creamy sauce for a lighter, unsaturated option" },
              { id: "keep", text: "Keeps protein and some carbohydrate so lunch lasts until 4" },
            ]}
            onDone={done}
          />
        )}
      />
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
        title: "Plan Jamie's day",
        wide: true,
        gate: "Clear the warnings, or make six changes",
        body: (
          <>
            <Note>
              Big idea 5: <em>what helps depends on your day</em> — when you last ate, and what&rsquo;s coming next.
            </Note>
            <p>
              Jamie has class 9–12 and 1–4, soccer practice 5–7, and goes to bed at 11. Right now Jamie skips breakfast and eats a late, big dinner. Move, add and resize
              meals until the warnings clear. Watch the energy line as you go.
            </p>
          </>
        ),
        visual: (done) => (
          <div data-coach="sim" className="w-full">
            <DaySimulator onDone={done} />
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
            <Note tone="warn">
              This module doesn&rsquo;t recommend any supplement or dose. For that, ask a doctor or a Registered Dietitian.
            </Note>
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
    tryTitle: "Real constraints, real advice",
    Try: ({ condition, onDone }) => (
      <Sequence
        onDone={onDone}
        first={(done) => (
          <PracticeChain
            onDone={done}
            items={[
              {
                id: "i5-budget",
                kc: "context_tradeoff",
                prompt: "You have $5 and a microwave for dinner. Options at the store: instant ramen, a can of black beans with a microwave rice cup, or a bag of chips and a soda. What's the best pick?",
                options: OPT("Instant ramen", "Black beans with microwave rice", "Chips and soda", "Skip dinner and save the money"),
                correct: "b",
                hints: { a: "Ramen is cheap, but what's mostly in it?", c: "Same money, very little protein or fiber — remember the 200 kcal pairs.", d: "A long gap until breakfast makes the next day harder." },
                explain: "Beans and rice cost about the same as ramen, but beans add protein, fiber and plant iron. Add a squeeze of lime or some salsa and you've got a vitamin C partner too.",
              },
              {
                id: "i5-veg",
                kc: "context_tradeoff",
                prompt: "Vegetarian dining-hall lunch: pasta with marinara and garlic bread. Practice is at 5. What's the best single add?",
                options: OPT("A second piece of garlic bread", "A scoop of chickpeas, or a tofu side", "Swap the pasta for a plain green salad", "A side of fries"),
                correct: "b",
                hints: { a: "That adds more of what the plate already has.", c: "That removes the fuel for practice and still adds no protein.", d: "More carbohydrate and fat; the missing role is still missing." },
                explain: "The plate is almost all carbohydrate. Chickpeas or tofu add protein, fiber and plant iron — the tomato sauce even brings some vitamin C to help absorb it.",
              },
            ]}
          />
        )}
        second={(done) => (
          <ExplainedTask
            id="E5"
            kc="context_tradeoff"
            condition={condition}
            scenario={
              <>
                <Scenario who="Lee, lunch at 12, soccer practice 5–7" tags={["Wants energy for practice"]}>
                  Lee&rsquo;s lunch is two fists of pasta with tomato sauce, nothing else. A teammate says, &ldquo;Cut the carbs before practice — they make you slow.&rdquo;
                </Scenario>
                <Meal items={[{ img: "/food/pasta.webp", label: "Pasta, tomato sauce", hand: "fist", n: 2 }]} />
              </>
            }
            prompt="What should Lee do?"
            questions={[
              {
                id: "q",
                options: OPT(
                  "Follow the advice: swap the pasta for a big salad",
                  "Cut the pasta in half and add nothing",
                  "Keep the pasta, add a palm of chicken and a fist of vegetables, and have a banana around 4",
                  "Keep lunch as it is and eat a big plate of pasta at 4:30",
                ),
                correct: "c",
                feedback: {
                  a: "That removes the carbohydrate that fuels a two-hour practice, and still adds no protein.",
                  b: "Less fuel for practice, and the protein and fiber are still missing.",
                  c: "Keeps the fuel, adds the protein and fiber that make lunch last, and a light snack an hour before practice tops up the small carbohydrate store.",
                  d: "A big meal half an hour before practice will still be sitting heavy at 5.",
                },
              },
            ]}
            scaffold="Think: is the advice right for this situation → what does practice need → what's missing, and when."
            why="Before a long, hard practice, carbohydrate is the fuel, and the body only stores a small amount — so the teammate's advice is wrong here. What's missing from lunch is protein and fiber, which make it last. A light snack like a banana about an hour before tops up energy without sitting heavy."
            points={[
              { id: "fuel", text: "Carbohydrate fuels practice; cutting it makes practice harder" },
              { id: "missing", text: "What's missing is protein (and fiber), so add it" },
              { id: "timing", text: "A light snack about an hour before practice, not a big meal" },
            ]}
            onDone={done}
          />
        )}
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
            <Note>
              This is general nutrition education, not individual medical or dietary advice. Personal needs differ. A Registered Dietitian can give you individual guidance.
            </Note>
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
        <p className="rounded-[24px] bg-tray p-6 text-[17px] leading-relaxed">
          That&rsquo;s the whole module. The post-check works like the pre-check: a few short questions, no feedback until the end.
        </p>
      </AutoDone>
    ),
  },
];
