"use client";

import type { Condition } from "@/lib/session";
import { AutoDone, Note, Term } from "./kit";
import { HandCards } from "./activities";
import { FourQuestions, MultiRoleList, NeedsCheck, SameBucketPairs, Sources, SRC, ThreeParts, WhenYouEat } from "./v2";
import { DayCheck, DayProtein, ExplainedTask, FadedBowl, FadedFour, FixLadder, HiddenPlates, KeepOrChange, Meal, PracticeChain, ProteinSort, Scenario, TwoDays } from "./v3";
import { Sequence } from "./kit";
import type { Slide } from "./kit";

/*
  v3 module. Four parts, about 25 minutes. Every part follows the same arc:
  guess or compare first → a short explanation → practice with per-option
  feedback → one main task. The five main tasks (E1–E5) are the only place the
  two versions differ: Version B writes why before seeing feedback.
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

export const CHAPTERS = ["Part 1 · What's really in it", "Part 2 · How much is there", "Part 3 · What today calls for", "Part 4 · Fix it for the situation", "Take it with you"];

const OPT = (...t: string[]) => t.map((text, i) => ({ id: "abcd"[i], text }));

export const LESSONS: Lesson[] = [
  /* ───────── Part 1 ───────── */
  {
    id: "p1-names",
    chapter: 0,
    short: "The name isn't the nutrition",
    title: "The name isn't the nutrition",
    minutes: 5,
    slides: [
      {
        title: "Same shelf, very different food",
        body: (
          <>
            <Note>
              Part 1 asks: <em>what is really in this food?</em>
            </Note>
            <p className="mt-4">
              Foods that sit side by side in the store can be very different inside. For each pair, guess which has more, then check the number.
            </p>
          </>
        ),
        visual: (
          <div data-coach="pairs" className="w-full">
            <SameBucketPairs />
          </div>
        ),
      },
      {
        title: "Judge one portion, not the shelf",
        body: (
          <>
            <Term word="A real protein source">One usual portion gives about 10 g of protein or more. That&rsquo;s the line food labels use for &ldquo;high in protein.&rdquo;</Term>
            <p className="mt-3">
              Some foods are shelved with protein but bring more fat: 2 tablespoons of peanut butter give about 7 g of protein and 16 g of fat. Others bring several roles
              at once: black beans are carbohydrate, protein <em>and</em> fiber.
            </p>
            <Sources items={[SRC.labelProtein, SRC.protein, SRC.fdc]} />
          </>
        ),
        visual: (
          <div data-coach="roles" className="w-full">
            <MultiRoleList />
          </div>
        ),
      },
    ],
    tryTitle: "How much protein is really there?",
    Try: ({ condition, onDone }) => (
      <Sequence
        onDone={onDone}
        first={(done) => <ProteinSort onDone={done} />}
        second={(done) => (
          <ExplainedTask
            id="E1"
            kc="real_source"
            condition={condition}
            scenario={
              <>
                <Scenario who="Sam, before a 9 am–12 pm class block">
                  Sam&rsquo;s breakfast is an almond-milk latte, a granola bar and a banana. Sam says, &ldquo;That&rsquo;s a high-protein breakfast.&rdquo;
                </Scenario>
                <Meal
                  items={[
                    { img: "/food/almond-milk.webp", label: "Almond-milk latte" },
                    { img: "/food/granola-bar.webp", label: "Granola bar" },
                    { img: "/food/banana.webp", label: "Banana" },
                  ]}
                />
              </>
            }
            prompt="Which one change would make protein a real part of this breakfast?"
            questions={[
              {
                id: "q",
                options: OPT("Add a second granola bar", "Swap the almond milk for dairy milk", "Add a cup of plain Greek yogurt", "Add a spoon of peanut butter to the banana"),
                correct: "c",
                feedback: {
                  a: "A second bar adds about 4 g of protein and a lot more carbohydrate. Still not a real source.",
                  b: "It helps: dairy milk has about 8 g a cup against 1 g. On its own it's still short of a real source.",
                  c: "A cup of plain Greek yogurt adds about 17 g of protein — a real source in one portion.",
                  d: "A spoon of peanut butter adds about 3–4 g of protein, and more fat than protein.",
                },
              },
            ]}
            scaffold="Think: what does one portion of each food bring → which one actually adds protein."
            why="Almond milk and granola bars sit near protein foods, but one portion of each brings very little protein (about 1 g and 4 g). To make protein a real part of a meal, add a food that brings about 10 g or more in one portion, like plain Greek yogurt."
            points={[
              { id: "portion", text: "Judges by the amount in one portion, not the name or the shelf" },
              { id: "low", text: "Notes that almond milk and the granola bar bring very little protein" },
              { id: "add", text: "Greek yogurt brings about 17 g in one cup, so it's a real source" },
            ]}
            onDone={done}
          />
        )}
      />
    ),
  },

  /* ───────── Part 2 ───────── */
  {
    id: "p2-amount",
    chapter: 1,
    short: "Amount is part of the choice",
    title: "Amount is part of the choice",
    minutes: 6,
    slides: [
      {
        title: "Your hand is a measuring tool",
        gate: "Open all four hand cards to continue",
        body: (
          <>
            <Note>
              Part 1 asked <em>what is in it?</em> Part 2 asks <em>how much is there?</em>
            </Note>
            <p className="mt-4">
              In a dining hall there&rsquo;s no label. Your hand is always with you. These are rough references for sizing a plate, not how much you should eat.
            </p>
            <p className="mt-3 text-[15px] text-muted">Hand sizes differ. Compare your fist with a measuring cup once, so you know what yours means.</p>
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
            <p>
              Plate B was stir-fried in about 2 tablespoons of olive oil. It looks almost the same as plate A, but it carries about 60% more energy.
            </p>
            <Note>Oil, creamy sauces, dressings and sweet drinks are small in size and big in energy. When you size a plate, ask what it was cooked in or topped with.</Note>
            <Sources items={[SRC.fats, SRC.portions]} />
          </>
        ),
        visual: (
          <div data-coach="plates" className="w-full">
            <HiddenPlates />
          </div>
        ),
      },
      {
        title: "Change the amount before you remove a food",
        body: (
          <>
            <p>
              Most meals get better by adjusting, not deleting. Removing a whole food often takes away a role you need, like the carbohydrate that fuels an afternoon of
              class or practice.
            </p>
            <Note>Work down this list. Removing a food comes last.</Note>
          </>
        ),
        visual: (
          <div data-coach="ladder" className="w-full">
            <FixLadder />
          </div>
        ),
      },
    ],
    tryTitle: "Size a bowl, then fix one",
    Try: ({ condition, onDone }) => (
      <Sequence
        onDone={onDone}
        first={(done) => <FadedBowl onDone={done} />}
        second={(done) => (
          <ExplainedTask
            id="E2"
            kc="portion_adjust"
            condition={condition}
            scenario={
              <>
                <Scenario who="Riley, lunch at 12, class until 4">
                  Riley often feels sluggish after this lunch and wants something lighter that still lasts until class ends.
                </Scenario>
                <Meal
                  items={[
                    { img: "/food/rice.webp", label: "White rice", hand: "fist", n: 3 },
                    { img: "/food/chicken.webp", label: "Chicken", hand: "palm", n: 1 },
                    { img: "/food/broccoli.webp", label: "A little broccoli" },
                    { img: "/food/oil-spoon.webp", label: "Creamy sauce", hand: "thumb", n: 3 },
                  ]}
                />
              </>
            }
            prompt="What is the best change?"
            questions={[
              {
                id: "q",
                options: OPT("Remove the rice", "Remove the chicken", "Halve the rice and the sauce, and add a fist of vegetables", "Swap it all for a side salad with the same sauce"),
                correct: "c",
                feedback: {
                  a: "Removing the rice takes away the carbohydrate that keeps Riley going until 4, and the sauce is still there.",
                  b: "The chicken is the only protein here. Without it the meal won't last.",
                  c: "Less of the dense parts (rice and sauce), the protein stays, and vegetables add volume.",
                  d: "A side salad is light, but with three thumbs of creamy sauce much of the energy stays, and there's little protein.",
                },
              },
            ]}
            scaffold="Think: which parts are big or dense → what has to stay so the meal lasts."
            why="Three thumbs of creamy sauce carry a lot of energy in a small amount, and three fists of rice is a big portion. Shrinking those two and adding vegetables makes lunch lighter without removing a role: the chicken's protein and some of the rice's carbohydrate keep Riley going until 4."
            points={[
              { id: "amount", text: "Changes amounts instead of removing a whole food" },
              { id: "sauce", text: "Notices the sauce carries a lot of energy in a small amount" },
              { id: "keep", text: "Keeps protein and some carbohydrate so lunch lasts until 4" },
            ]}
            onDone={done}
          />
        )}
      />
    ),
  },

  /* ───────── Part 3 ───────── */
  {
    id: "p3-today",
    chapter: 2,
    short: "What today calls for",
    title: "What today calls for",
    minutes: 6,
    slides: [
      {
        title: "Your day's energy has three parts",
        top: true,
        gate: "Turn over all three cards to continue",
        body: (
          <>
            <Note>
              Part 2 asked <em>how much is there?</em> Part 3 asks <em>what does today call for?</em>
            </Note>
            <p className="mt-4">Your body uses energy all day, not only during exercise. Dietitians often describe it in three parts. Tap each card.</p>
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
        gate: "Check your answer to continue",
        body: <p>Compare a class day with a practice day. Which parts of your energy use change?</p>,
        visual: (done) => (
          <div data-coach="needs" className="w-full">
            <NeedsCheck onDone={done} />
          </div>
        ),
      },
      {
        title: "What comes next changes what helps",
        top: true,
        body: (
          <>
            <p>
              Many people do well eating about every 4 hours. Two things decide what helps right now: <strong>how long it&rsquo;s been</strong> since you ate, and{" "}
              <strong>what&rsquo;s coming next</strong>.
            </p>
            <Note tone="warn">A habit you already have isn&rsquo;t automatically the right move for today.</Note>
            <Sources items={[SRC.timing, SRC.breakfast]} />
          </>
        ),
        visual: (
          <div data-coach="when" className="w-full">
            <WhenYouEat />
          </div>
        ),
      },
    ],
    tryTitle: "Keep it or change it",
    Try: ({ condition, onDone }) => (
      <Sequence
        onDone={onDone}
        first={(done) => <KeepOrChange onDone={done} />}
        second={(done) => (
          <ExplainedTask
            id="E3"
            kc="needs_timing"
            condition={condition}
            scenario={
              <>
                <Scenario who="Jamie, soccer practice at 5 pm both days">
                  On Monday, Jamie ate lunch at 11:30. On Wednesday, Jamie had a big late lunch at 2:30. What should Jamie do at 3:30 on each day?
                </Scenario>
                <TwoDays />
              </>
            }
            questions={[
              {
                id: "mon",
                label: "Monday, 3:30 pm",
                options: OPT("Another full meal", "A burger and fries", "A banana and a cup of Greek yogurt", "Water, or a piece of fruit if hungry"),
                correct: "c",
                feedback: {
                  a: "A full meal 1½ hours before practice sits heavily.",
                  b: "Heavy and slow to digest right before practice.",
                  c: "Four hours after lunch with practice ahead: carbohydrate to fuel it, protein so it lasts, light enough to digest.",
                  d: "Light, but probably not enough after a 4-hour gap with two hours of practice ahead.",
                },
              },
              {
                id: "wed",
                label: "Wednesday, 3:30 pm",
                options: OPT("Another full meal", "A burger and fries", "A banana and a cup of Greek yogurt", "Water, or a piece of fruit if hungry"),
                correct: "d",
                feedback: {
                  a: "Jamie ate a big meal an hour ago. Another one will sit heavily at practice.",
                  b: "Jamie ate a big meal an hour ago. This will sit heavily at practice.",
                  c: "Not harmful, but an hour after a big lunch Jamie likely doesn't need more yet.",
                  d: "Lunch was an hour ago and is still being digested; Jamie already has fuel for practice.",
                },
              },
            ]}
            explainPrompt="Before you see the answer: why did you choose what you did for each day? Write one sentence."
            scaffold="Think: how long since the last meal → what's coming next."
            why="The same snack is a good choice on Monday and a weak one on Wednesday. What helps depends on how long it's been since the last meal and what's coming next: after a 4-hour gap with practice ahead, a light carbohydrate-plus-protein snack fuels it; an hour after a big lunch, Jamie already has fuel."
            points={[
              { id: "gap", text: "Looks at how long it's been since the last meal" },
              { id: "next", text: "Looks at what's coming next (practice soon, so light and easy to digest)" },
              { id: "same", text: "Says the same snack can be right one day and not the other" },
            ]}
            onDone={done}
          />
        )}
      />
    ),
  },

  /* ───────── Part 4 ───────── */
  {
    id: "p4-fix",
    chapter: 3,
    short: "Fix it for the situation",
    title: "Fix it for the situation",
    minutes: 5,
    slides: [
      {
        title: "Four questions, worked for you",
        body: (
          <>
            <Note>
              Part 4 puts it together: <em>what is there, how much, what does the situation call for, and what is one reasonable change?</em>
            </Note>
            <p className="mt-4">A plain bagel and orange juice at 8:00, then classes until 12:30 with no break.</p>
          </>
        ),
        visual: (
          <div data-coach="four" className="w-full">
            <FourQuestions
              items={[
                { q: "What's there?", a: "Mostly carbohydrate; very little protein or fiber." },
                { q: "How much?", a: "A fairly small meal." },
                { q: "What's the situation?", a: "4½ hours of class, nowhere to eat." },
                { q: "One reasonable change?", a: "Add Greek yogurt or an egg for protein, so breakfast lasts longer." },
              ]}
            />
          </div>
        ),
      },
      {
        title: "Now you do the last two",
        gate: "Answer questions 3 and 4 to continue",
        top: true,
        body: <p>The first two questions are answered for you. Work out the situation and one reasonable change.</p>,
        visual: (done) => (
          <div data-coach="faded" className="w-full">
            <FadedFour onDone={done} />
          </div>
        ),
      },
    ],
    tryTitle: "Three different situations",
    Try: ({ condition, onDone }) => (
      <Sequence
        onDone={onDone}
        first={(done) => (
          <PracticeChain
            onDone={done}
            items={[
              {
                id: "p4-mix-late",
                kc: "context_tradeoff",
                prompt: "It's 10 pm. You skipped dinner for a group project and you're starving. In your room: bread, eggs, an apple and a bag of chips. What's the best move?",
                options: OPT("Eat the whole bag of chips", "Nothing — it's too late to eat", "Two eggs on toast, and the apple", "Just the apple"),
                correct: "c",
                hints: { a: "Chips are quick, but mostly fat and carbohydrate; you'll be hungry again soon.", b: "Going to bed starving makes the gap until breakfast very long.", d: "An apple alone is light for a missed dinner." },
                explain: "A moderate meal with carbohydrate and protein ends the gap without overdoing it, so you can sleep and eat breakfast as usual.",
              },
              {
                id: "p4-mix-veg",
                kc: "context_tradeoff",
                prompt: "Vegetarian lunch at the dining hall: pasta with marinara and garlic bread. What's the best single add?",
                options: OPT("A second piece of garlic bread", "A scoop of chickpeas or lentils", "Swap the pasta for a green salad", "A side of fries"),
                correct: "b",
                hints: { a: "That adds more of what the plate already has.", c: "That removes the carbohydrate and still adds no protein.", d: "More carbohydrate and fat; the missing role is still missing." },
                explain: "The plate is almost all carbohydrate. Chickpeas or lentils add protein and fiber, so lunch lasts longer.",
              },
              {
                id: "p4-mix-exam",
                kc: "context_tradeoff",
                prompt: "A 3-hour exam starts at 9. You usually grab only a glass of orange juice. What's one reasonable change?",
                options: OPT("Skip the juice too, to stay sharp", "Add toast with peanut butter, or a yogurt", "A large coffee instead", "Two glasses of juice"),
                correct: "b",
                hints: { a: "A 3-hour exam on an empty stomach makes focusing harder.", c: "Coffee isn't food; the gap stays.", d: "More juice is more quick sugar that won't last three hours." },
                explain: "Juice is quick carbohydrate that doesn't last. Adding protein and some fat (peanut butter, yogurt) makes breakfast last through the exam.",
              },
            ]}
          />
        )}
        second={(done) => (
          <ExplainedTask
            id="E4"
            kc="context_tradeoff"
            condition={condition}
            scenario={
              <>
                <Scenario who="Lee, lunch at 12, practice at 5" tags={["Wants energy for practice"]}>
                  Lee&rsquo;s lunch is two fists of pasta with tomato sauce, nothing else. A friend says, &ldquo;Cut the carbs before practice.&rdquo;
                </Scenario>
                <Meal items={[{ img: "/food/pasta.webp", label: "Pasta, tomato sauce", hand: "fist", n: 2 }]} />
              </>
            }
            prompt="What is the best change?"
            questions={[
              {
                id: "q",
                options: OPT("Swap the pasta for a big salad", "Cut the pasta in half", "Keep the pasta and add a palm of chicken and a fist of vegetables", "Add a second bowl of pasta"),
                correct: "c",
                feedback: {
                  a: "A salad cuts the carbohydrate that fuels practice and still has no protein.",
                  b: "Less fuel for practice, and still no protein or fiber.",
                  c: "Keeps the fuel and adds the protein and fiber that were missing.",
                  d: "More fuel, but still missing protein and fiber, and heavy.",
                },
              },
            ]}
            scaffold="Think: what does practice need → what's missing from this lunch."
            why="Before practice, carbohydrate is fuel, so the pasta isn't the problem. What's missing is protein and fiber. Adding what's missing beats removing what's useful; cutting the carbs would make practice harder."
            points={[
              { id: "fuel", text: "Carbohydrate from the pasta is fuel for practice" },
              { id: "missing", text: "What's missing is protein (and fiber)" },
              { id: "add", text: "Adding what's missing beats removing what's useful" },
            ]}
            onDone={done}
          />
        )}
      />
    ),
  },
  {
    id: "p4-day",
    chapter: 3,
    short: "Look at the whole day",
    title: "Look at the whole day",
    minutes: 3,
    slides: [
      {
        title: "A fix in one place can shift another",
        body: (
          <>
            <p>
              Before you change one meal, look across the day. Adding a role where it&rsquo;s missing usually helps more than piling more onto a meal that already has
              plenty, and removing a food to fix one thing can take away something you need.
            </p>
            <Note>Ask these three questions before you pick a change.</Note>
          </>
        ),
        visual: (
          <div data-coach="daycheck" className="w-full">
            <DayCheck />
          </div>
        ),
      },
    ],
    tryTitle: "Balance Priya's day",
    Try: ({ condition, onDone }) => (
      <ExplainedTask
        id="E5"
        kc="whole_day"
        condition={condition}
        scenario={
          <>
            <Scenario who="Priya, classes 9 to 3">Priya feels hungry by mid-morning and snacks a lot late at night.</Scenario>
            <DayProtein
              meals={[
                { time: "7:30", what: "Toast with jam, orange juice", g: 4 },
                { time: "12:30", what: "Pasta with tomato sauce", g: 8 },
                { time: "4:00", what: "An apple", g: 0 },
                { time: "8:00", what: "Chicken, rice and broccoli", g: 38 },
              ]}
            />
          </>
        }
        prompt="Which one change balances her day best?"
        questions={[
          {
            id: "q",
            options: OPT("A bigger piece of chicken at dinner", "Add plain Greek yogurt or eggs to breakfast", "A protein shake after dinner", "Remove the rice at dinner"),
            correct: "b",
            feedback: {
              a: "Dinner already has most of her protein; more there doesn't help the mornings.",
              b: "Protein goes where it's missing, so breakfast lasts through the morning.",
              c: "Adds to the evening, where she already has plenty.",
              d: "Takes away carbohydrate at dinner and does nothing for the morning.",
            },
          },
        ]}
        scaffold="Think: where across the day is protein missing → where is there already plenty."
        why="Look across the day first: almost all of Priya's protein comes at dinner, and breakfast is mostly carbohydrate. Adding protein at breakfast fills the gap where it is, which helps the hungry mornings; adding more at night piles it where there is already plenty."
        points={[
          { id: "across", text: "Looks across the whole day, not one meal" },
          { id: "where", text: "Breakfast is where protein is missing" },
          { id: "pile", text: "Adding at dinner piles it where there's already plenty" },
        ]}
        onDone={onDone}
      />
    ),
  },

  /* ───────── Wrap-up ───────── */
  {
    id: "w-checklist",
    chapter: 4,
    short: "Four questions for any meal",
    title: "Four questions for any meal",
    minutes: 1,
    slides: [
      {
        title: "Take these with you",
        body: (
          <>
            <Note>
              This is general nutrition education, not individual medical or dietary advice. Personal needs differ. A Registered Dietitian can give you individual guidance.
            </Note>
            <Sources items={[SRC.fdc, SRC.portions, SRC.timing, SRC.plate]} />
          </>
        ),
        visual: (
          <FourQuestions
            items={[
              { q: "What's really in it?", a: "Judge one portion, not the name. Many foods play more than one role." },
              { q: "How much is there?", a: "Use your hand. Watch for oil, sauces and drinks." },
              { q: "What does today call for?", a: "How long since you ate, and what's coming next." },
              { q: "One reasonable change?", a: "Add what's missing, swap, or adjust an amount before removing a food." },
            ]}
          />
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
