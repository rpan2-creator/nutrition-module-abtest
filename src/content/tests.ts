import type { KC } from "./kcs";

/**
 * v6: two parallel 10-item forms, one or two per big idea. Item n in form A and
 * item n in form B test the same KC with foods and situations that never appear
 * in the lessons (transfer, not recall). Everyone takes A as the pre-check and
 * B as the post-check. Items 1–9 are auto-scored (0–9); the last item is an
 * explanation scored 0–2 by two raters blind to version.
 * Food values are approximate USDA FoodData Central figures for one usual serving.
 */

export interface Option {
  id: string;
  text: string;
  /** A food picture; when every option has one, options show as picture cards. */
  img?: string;
  /** Set apart from the real options (used for "I'm not sure"). */
  aside?: boolean;
}

/** Answer id for "I'm not sure" on the pre/post checks. Scored as incorrect, logged on its own. */
export const UNSURE = "unsure";
export const UNSURE_OPTION: Option = { id: UNSURE, text: "I'm not sure", aside: true };

interface BaseItem {
  id: string;
  kc: KC;
  prompt: string;
  image?: string;
  /** Several pictures shown side by side (e.g. the two foods a question compares). Only foods the question names. */
  images?: string[];
  /** Shown after the test, on the results page only. Tests give no feedback. */
  explanation: string;
}

export interface ChoiceItem extends BaseItem {
  type: "choice";
  options: Option[];
  correct: string;
}

export interface MultiItem extends BaseItem {
  type: "multi";
  options: Option[];
  correct: string[];
}

export interface TextItem extends BaseItem {
  type: "text";
  placeholder: string;
  /** Not auto-scored; coded by the team from the admin export. */
  rubric: string;
}

export type TestItem = ChoiceItem | MultiItem | TextItem;

const o = (...texts: string[]): Option[] => texts.map((text, i) => ({ id: "abcde"[i], text }));
/** Options with pictures: pass [text, imageId] pairs. */
const oi = (...pairs: [string, string][]): Option[] => pairs.map(([text, img], i) => ({ id: "abcde"[i], text, img: img.startsWith("/") ? img : `/food/${img}.webp` }));

export const FORM_A: TestItem[] = [
  {
    id: "A1",
    kc: "digestion_speed",
    type: "choice",
    prompt: "A 2-hour lab starts in 30 minutes. Which snack will give you the steadiest energy through the lab?",
    options: oi(["A can of cola", "soda"], ["A sleeve of white crackers", "crackers"], ["Whole-grain toast with an egg", "egg"], ["A pack of sports gummies", "gummies"]),
    correct: "c",
    explanation: "Whole-grain toast brings fiber and the egg brings protein and fat, so it digests slowly. Cola, crackers and gummies are mostly fast sugar or refined starch: a quick rise and a quick drop.",
  },
  {
    id: "A2",
    kc: "digestion_speed",
    type: "choice",
    prompt: "Which addition would make a bowl of white rice stay in your stomach longer, so it keeps you full longer?",
    options: o("A second scoop of white rice", "A glass of apple juice", "Tofu cooked in a little sesame oil", "A sprinkle of sugar"),
    images: ["/food/rice.webp"],
    correct: "c",
    explanation: "Protein (tofu) and fat (sesame oil) slow digestion. More rice, juice or sugar add fast carbohydrate, which moves on quickly.",
  },
  {
    id: "A3",
    kc: "storage",
    type: "choice",
    prompt: "Dev eats almost no fruit, vegetables or whole grains during the week, but takes one high-dose vitamin B1 pill every Sunday. Why won't that cover the week?",
    options: o(
      "B1 is water-soluble: the body uses what it needs and most of the extra leaves in urine",
      "B1 is fat-soluble, so it all gets stored and builds up",
      "The body can't absorb vitamins from pills at all",
      "It will cover the week, as long as the dose is high",
    ),
    correct: "a",
    explanation: "B vitamins (except B12) and vitamin C are water-soluble and aren't stored much, so you need them regularly from food. A big weekly dose mostly leaves the body.",
  },
  {
    id: "A4",
    kc: "protein_spread",
    type: "choice",
    prompt: "Jordan wants to build muscle. Protein in a usual day: breakfast 5 g, lunch 10 g, dinner 70 g. What is the best change?",
    options: o("Add a protein shake before bed", "Add protein at breakfast and lunch", "Make dinner even bigger", "Nothing — the day's total is high"),
    correct: "b",
    explanation: "The body doesn't keep a spare protein tank, so muscles get a steady supply when each meal brings some. Adding more at night piles it where there's already plenty.",
  },
  {
    id: "A5",
    kc: "absorption",
    type: "choice",
    prompt: "You're having a bean-and-rice burrito. Which side would help you absorb the most iron from it?",
    options: oi(["A glass of milk", "milk"], ["Bell-pepper salsa with a squeeze of lime", "bell-pepper"], ["A large iced tea", "tea"], ["Extra cheese", "cheese-stick"]),
    correct: "b",
    explanation: "Vitamin C (bell pepper, lime) helps your body absorb plant iron. Tea at the meal blocks some of it, and milk and cheese don't help.",
  },
  {
    id: "A6",
    kc: "micronutrient_source",
    type: "choice",
    prompt: "Ana doesn't eat dairy. Which is the most reliable calcium source for her?",
    options: oi(["A large spinach salad", "spinach"], ["Fortified soy milk (shaken)", "soy-milk"], ["Unfortified almond milk", "almond-milk"], ["Brown rice", "brown-rice"]),
    correct: "b",
    explanation: "Fortified soy milk brings about as much calcium as dairy milk (shake it — the calcium settles). Spinach's calcium is poorly absorbed, and unfortified almond milk and rice bring very little.",
  },
  {
    id: "A7",
    kc: "calorie_density",
    type: "multi",
    prompt: "Each of these is about 200 kcal. Which TWO bring the most protein and fiber?",
    options: oi(["About 1 cup of shelled edamame", "edamame"], ["A glazed doughnut", "doughnut"], ["A bag of pretzels", "pretzels"], ["About 1½ cups of lentil soup", "lentil-soup"], ["1⅓ cans of soda", "soda"]),
    correct: ["a", "d"],
    explanation: "Edamame and lentils bring a lot of protein and fiber for their calories. The doughnut, pretzels and soda bring the same energy with almost none.",
  },
  {
    id: "A8",
    kc: "needs_timing",
    type: "choice",
    prompt: "A long lab meant Morgan ate a big, late lunch at 3:30. Soccer practice starts at 5. What's best for Morgan at 4:30?",
    options: oi(["Another full meal", "meal"], ["A large smoothie", "smoothie"], ["Water, or a small piece of fruit if hungry", "water"], ["An energy drink", "energy-drink"]),
    correct: "c",
    explanation: "Morgan ate a big meal an hour ago, which is still digesting and will fuel practice. More food now will sit heavily. What helps depends on when you last ate and what's next.",
  },
  {
    id: "A10",
    kc: "hydration",
    type: "choice",
    prompt: "It's a practice day: soccer from 5 to 7 pm. Which water plan helps most?",
    options: oi(
      ["Save it: drink most of it at night, after dinner", "/art/jamie-sleep.webp"],
      ["A glass or two in the hours before, sips during, more after", "water"],
      ["An energy drink right before practice instead", "energy-drink"],
      ["Nothing until you feel very thirsty", "/art/jamie-exhausted.webp"],
    ),
    correct: "b",
    explanation: "Drinking before practice, sipping during and replacing fluid after keeps you hydrated when you sweat. Saving it for the night, or waiting until you're very thirsty, leaves you low when you need it.",
  },
  {
    id: "A9",
    kc: "causal_justification",
    type: "text",
    prompt: "Riley usually eats only a plain white roll before a 3-hour afternoon class and is hungry within an hour. A friend suggests adding peanut butter. In one sentence, explain why that could help.",
    placeholder: "Write one sentence.",
    rubric:
      "0–2. 1 point: names the mechanism (peanut butter adds fat and some protein, which slow digestion / make it last). 1 point: links it to the situation (a white roll is mostly fast carbohydrate; the class is long).",
    explanation: "A white roll is mostly refined starch that digests fast. Peanut butter adds fat and protein, which slow digestion, so energy lasts through a long class.",
  },
];

export const FORM_B: TestItem[] = [
  {
    id: "B1",
    kc: "digestion_speed",
    type: "choice",
    prompt: "Class starts in 30 minutes and runs 2 hours. Which snack will give you the steadiest energy through class?",
    options: oi(["A bottle of fruit punch", "orange-juice"], ["A few plain rice cakes", "crackers"], ["A pear with a cheese stick", "pear"], ["A candy bar", "chocolate"]),
    correct: "c",
    explanation: "The pear brings fiber and the cheese brings protein and fat, so it digests slowly. Fruit punch, rice cakes and candy are mostly fast sugar or refined starch.",
  },
  {
    id: "B2",
    kc: "digestion_speed",
    type: "choice",
    prompt: "Which addition would make a slice of white toast keep you full longer?",
    options: o("Jam", "Peanut butter", "Honey", "A second slice of white toast"),
    images: ["/food/bread.webp"],
    correct: "b",
    explanation: "Peanut butter adds fat and some protein, which slow digestion. Jam, honey and more white toast add fast carbohydrate.",
  },
  {
    id: "B3",
    kc: "storage",
    type: "choice",
    prompt: "Lin skips most fruit, vegetables and whole grains during the week, but takes one high-dose vitamin B6 pill every Sunday. Why won't that cover the week?",
    options: o(
      "B6 is water-soluble: the body uses what it needs and most of the extra leaves in urine",
      "B6 is fat-soluble, so it all gets stored and builds up",
      "The body can't absorb vitamins from pills at all",
      "It will cover the week, as long as the dose is high",
    ),
    correct: "a",
    explanation: "B vitamins (except B12) and vitamin C are water-soluble and aren't stored much, so you need them regularly from food.",
  },
  {
    id: "B4",
    kc: "protein_spread",
    type: "choice",
    prompt: "Sam wants to build muscle. Protein in a usual day: breakfast 3 g, lunch 6 g, dinner 80 g. What is the best change?",
    options: o("Make dinner even bigger", "Nothing — the day's total is high", "Add protein at breakfast and lunch", "Add a protein shake before bed"),
    correct: "c",
    explanation: "Extra protein isn't stored for later, so spreading it across meals gives muscles a steady supply. More at night piles it where there's already plenty.",
  },
  {
    id: "B5",
    kc: "absorption",
    type: "choice",
    prompt: "You're having a tofu-and-rice stir-fry. Which addition would help you absorb the most iron from it?",
    options: oi(["A cup of coffee with the meal", "coffee"], ["Broccoli and red pepper in the stir-fry", "bell-pepper"], ["A glass of black tea", "tea"], ["A glass of milk", "milk"]),
    correct: "b",
    explanation: "Broccoli and red pepper bring vitamin C, which helps you absorb plant iron. Coffee and tea at the meal block some of it; milk doesn't help.",
  },
  {
    id: "B6",
    kc: "micronutrient_source",
    type: "choice",
    prompt: "Which vitamin helps your body absorb the calcium you eat?",
    options: o("Vitamin D", "Vitamin C", "Vitamin B12", "Vitamin K"),
    correct: "a",
    explanation: "Vitamin D helps your body absorb calcium. In winter at Pittsburgh's latitude, the sun is too weak for your skin to make much, so food sources like salmon and fortified milk matter more.",
  },
  {
    id: "B7",
    kc: "calorie_density",
    type: "multi",
    prompt: "Each of these is about 200 kcal. Which TWO bring the most protein and fiber?",
    options: oi(["A small handful of pumpkin seeds (about 1⅓ oz)", "pumpkin-seeds"], ["A pack of fruit gummies", "gummies"], ["A butter croissant", "croissant"], ["About 1½ cups of black-bean soup", "black-beans"], ["A sweet iced coffee", "iced-latte"]),
    correct: ["a", "d"],
    explanation: "Pumpkin seeds and black-bean soup bring protein and fiber with their calories. Gummies, a croissant and sweet coffee bring the same energy with almost none.",
  },
  {
    id: "B8",
    kc: "needs_timing",
    type: "choice",
    prompt: "An exam ran late, so Ellie ate a big breakfast-lunch at 11:00. Swim practice starts at 12:30. What's best for Ellie at 12:00?",
    options: oi(["A full lunch", "meal"], ["A burger and fries", "burger"], ["Water, or a small piece of fruit if hungry", "water"], ["An energy drink", "energy-drink"]),
    correct: "c",
    explanation: "Ellie ate a big meal an hour ago that's still digesting and will fuel practice. More food now will sit heavily.",
  },
  {
    id: "B10",
    kc: "hydration",
    type: "choice",
    prompt: "At 3 pm your urine is dark yellow, and you have practice at 5. What's the best move?",
    options: oi(
      ["Drink water now, and sip during practice", "water"],
      ["Have an energy drink before practice", "energy-drink"],
      ["Wait until after practice to drink", "/art/jamie-exhausted.webp"],
      ["Take a multivitamin", "vitamins"],
    ),
    correct: "a",
    explanation: "Dark yellow usually means you're low on fluids. Water now and sips during practice fix that. Caffeine drinks and vitamins don't.",
  },
  {
    id: "B9",
    kc: "causal_justification",
    type: "text",
    prompt: "Before a 9 am exam that runs until noon, Jess usually eats only a banana. A friend suggests adding a cup of Greek yogurt. In one sentence, explain why that could help.",
    placeholder: "Write one sentence.",
    rubric:
      "0–2. 1 point: names the mechanism (Greek yogurt adds protein, which digests slower / keeps you full). 1 point: links it to the situation (a banana alone is mostly fast carbohydrate; the exam runs a long morning).",
    explanation: "A banana is mostly carbohydrate. Greek yogurt adds protein, which slows digestion, so breakfast lasts through a three-hour exam.",
  },
];
export function formFor(_order: "AB" | "BA" | undefined, which: "pre" | "post") {
  return which === "pre" ? { form: FORM_A, name: "A" } : { form: FORM_B, name: "B" };
}

export function isCorrect(item: TestItem, answer: unknown): boolean | null {
  if (item.type === "text") return null;
  if (item.type === "choice") return answer === item.correct;
  const a = Array.isArray(answer) ? [...answer].sort() : [];
  return a.length === item.correct.length && [...item.correct].sort().every((v, i) => v === a[i]);
}
