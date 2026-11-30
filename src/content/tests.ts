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

/*
  Pre/post: 10 matched pairs, same order for both groups (revised outline).
  1 steadiest snack · 2 which addition keeps you full · 3 weekly vitamin pill ·
  4 protein spread · 5 pairing in a new situation · 6 timing + what makes a meal last ·
  7 protein & fiber per 200 kcal · 8 timing after a big meal · 9 open item · 10 water.
  Post items are never near-copies of pre items and never easier.
*/
export const FORM_A: TestItem[] = [
  {
    id: "A1",
    kc: "digestion_speed",
    type: "choice",
    prompt: "A 2-hour lab starts in 30 minutes. Which snack will give you the steadiest energy through the lab?",
    options: oi(["A can of cola", "soda"], ["A sleeve of white crackers", "crackers"], ["Whole-grain toast with an egg", "egg"], ["A pack of sports gummies", "gummies"]),
    correct: "c",
    explanation: "Whole-grain toast brings fiber and the egg brings protein and fat, so it digests slowly. Cola, crackers and gummies are mostly fast sugar or refined starch: energy that comes fast and fades fast.",
  },
  {
    id: "A2",
    kc: "digestion_speed",
    type: "choice",
    prompt: "Which addition would make a bowl of white rice keep you full longer?",
    options: o("A second scoop of white rice", "A glass of apple juice", "Tofu cooked in a little sesame oil", "A sprinkle of sugar"),
    images: ["/food/rice.webp"],
    correct: "c",
    explanation: "Protein (tofu) and fat (sesame oil) slow digestion. More rice, juice or sugar add fast carbohydrate, which moves on quickly.",
  },
  {
    id: "A3",
    kc: "storage",
    type: "choice",
    prompt: "Dev eats almost no fruit or vegetables during the week, but takes one high-dose vitamin C pill every Sunday. Why won't that cover the week?",
    options: o(
      "Vitamin C isn't stored much: the body uses what it needs and most of the extra leaves in urine",
      "Vitamin C is stored in fat, so too much builds up",
      "The body can't absorb vitamins from pills at all",
      "It will cover the week, as long as the dose is high",
    ),
    correct: "a",
    explanation: "Vitamin C is water-soluble and isn't stored much, so you need it regularly from food. A big weekly dose mostly leaves the body.",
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
    kc: "snack_pairing",
    type: "choice",
    prompt: "Sam grabs a plain bagel before a 3-hour shift at the campus café and is usually starving by the second hour. What should Sam add?",
    options: oi(["A glass of orange juice", "orange-juice"], ["A spoon of jam", "toast-jam"], ["A slice of cheese and an apple", "cheese-stick"], ["A can of soda", "soda"]),
    correct: "c",
    explanation: "Cheese brings protein and fat and the apple brings fiber, so the bagel's energy lasts. Juice, jam and soda add more fast sugar.",
  },
  {
    id: "A6",
    kc: "transfer",
    type: "choice",
    prompt: "Your exam runs from 9 to 12, and you usually wake up at 7:30. Which breakfast plan works best?",
    options: o(
      "Nothing until after the exam, so you don't feel heavy",
      "Oatmeal with milk and a handful of nuts around 8",
      "A glazed doughnut and coffee at 8:50, right before the exam",
      "A huge stack of pancakes with syrup at 7:30",
    ),
    correct: "b",
    explanation: "Eating about an hour before gives time to digest, and oatmeal with milk and nuts brings carbohydrate plus protein, fat and fiber, so it lasts until noon. Nothing, a sugary doughnut, or a huge syrupy meal all leave you low or heavy during the exam.",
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
    id: "A9",
    kc: "causal_justification",
    type: "text",
    prompt: "Riley usually eats only a plain white roll before a 3-hour afternoon class and is hungry within an hour. A friend suggests adding peanut butter. In one sentence, explain why that could help.",
    placeholder: "Write one sentence.",
    rubric:
      "0–2. 1 point: names the mechanism (peanut butter adds fat and some protein, which slow digestion / make it last). 1 point: links it to the situation (a white roll is mostly fast carbohydrate; the class is long).",
    explanation: "A white roll is mostly refined starch that digests fast. Peanut butter adds fat and protein, which slow digestion, so energy lasts through a long class.",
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
    options: o("Jam", "Honey", "A scrambled egg", "A second slice of white toast"),
    images: ["/food/bread.webp"],
    correct: "c",
    explanation: "The egg adds protein and fat, which slow digestion. Jam, honey and more white toast add fast carbohydrate.",
  },
  {
    id: "B3",
    kc: "storage",
    type: "choice",
    prompt: "Lin rarely eats whole grains, eggs or dairy, the usual sources of B vitamins. Which plan keeps Lin covered best?",
    options: o(
      "One high-dose B-vitamin pill every Sunday",
      "Some eggs, milk, yogurt or whole grains on most days",
      "A double dose twice a month",
      "Nothing — B vitamins are stored for months",
    ),
    correct: "b",
    explanation: "Most B vitamins are water-soluble and aren't stored much (B12 is the exception), so a regular supply from food beats one big dose. Extra from a big pill mostly leaves in urine.",
  },
  {
    id: "B4",
    kc: "protein_spread",
    type: "choice",
    prompt: "Four students each eat about 90 g of protein a day. Whose day gives their muscles the steadiest supply?",
    options: o(
      "Breakfast 0 g · lunch 10 g · dinner 80 g",
      "Breakfast 5 g · lunch 5 g · dinner 50 g · a 30 g shake at bedtime",
      "Breakfast 25 g · lunch 30 g · dinner 35 g",
      "Breakfast 60 g · lunch 10 g · dinner 20 g",
    ),
    correct: "c",
    explanation: "Protein isn't stored for later, so muscles get a steady supply when every meal brings a good amount. The other days pile most of it into one or two moments.",
  },
  {
    id: "B5",
    kc: "snack_pairing",
    type: "choice",
    prompt: "Ari eats a banana before a 2-hour chemistry lab and is hungry halfway through. What should Ari add?",
    options: oi(["A second banana", "banana"], ["A handful of almonds", "almonds"], ["A sports drink", "energy-drink"], ["A few pieces of candy", "gummies"]),
    correct: "b",
    explanation: "Almonds bring fat, protein and fiber, which slow digestion so the banana's energy lasts. Another banana, a sports drink or candy add more fast sugar.",
  },
  {
    id: "B6",
    kc: "transfer",
    type: "choice",
    prompt: "You last ate at 12:30. You're hungry at 4, and practice starts at 5. Which plan works best?",
    options: o(
      "A small yogurt with granola and a banana at 4",
      "A burger and fries at 4:30",
      "Nothing until after practice, so you don't feel heavy",
      "An energy drink at 4:50",
    ),
    correct: "a",
    explanation: "It's been a while since lunch and practice is in an hour, so a light snack that pairs carbohydrate with protein fuels you without sitting heavily. A big greasy meal right before is too heavy; nothing or an energy drink leaves you low.",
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
    prompt: "Kai had a big dinner at 6 pm. At 9 pm, while studying, Kai feels a little hungry and goes to bed at 11:30. What's best?",
    options: oi(["A second full dinner", "meal"], ["A small snack, like yogurt or an apple with peanut butter", "yogurt"], ["An energy drink to keep studying", "energy-drink"], ["A large milkshake", "smoothie"]),
    correct: "b",
    explanation: "Dinner was three hours ago and bed is still a while off, so a small snack is enough. A second dinner or a big milkshake is too much before bed, and an energy drink isn't food and makes sleep harder.",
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
  {
    id: "B10",
    kc: "hydration",
    type: "choice",
    prompt: "It's a tournament day: games at 10 am and 2 pm. Which water plan helps most?",
    options: oi(
      ["Water with breakfast, sips during games, a refill in between", "water"],
      ["Drink a lot only after the second game", "/art/jamie-exhausted.webp"],
      ["Energy drinks instead of water", "energy-drink"],
      ["Nothing until you feel very thirsty", "/art/jamie-sleep.webp"],
    ),
    correct: "a",
    explanation: "Drinking before, sipping during and refilling between games keeps you hydrated while you sweat. Waiting until after, or until you're very thirsty, leaves you low when you need it.",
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
