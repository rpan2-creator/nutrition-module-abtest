import type { KC } from "./kcs";

/**
 * Two parallel 10-item forms (Pre/Post Check Revision, Nov 30). Item n in form A and
 * item n in form B test the same skill from the same module part; each part is tested
 * twice. Applied items use foods and situations that differ from the lessons; the three
 * factual items check core facts the module teaches. Everyone takes A as the pre-check
 * and B as the post-check. Items 1–8 and 10 are auto-scored; item 9 is an explanation
 * scored 0–2 by two raters blind to version.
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
  /** Optional caption under each picture in `images`. */
  imageLabels?: string[];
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
  Pre/post: 10 matched pairs, same order for both groups (Pre/Post Check Revision, Nov 30).
  Every module part is tested twice: 3 factual, 6 applied, 1 written explanation.
  1 steadiest snack (P2, applied) · 2 energy per gram (P1, factual) · 3 stored or not (P3, factual) ·
  4 protein spread (P3, applied) · 5 foods with several roles (P1, applied) · 6 timing before what's next (P5, applied) ·
  7 protein & fiber per 200 kcal (P4, applied) · 8 fat types (P4, factual) · 9 explain why it helps (P2, written) · 10 water plan (P5, applied).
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
    kc: "energy_density",
    type: "choice",
    prompt: "About how many calories does 1 gram of fat give?",
    options: o("4 kcal", "7 kcal", "9 kcal", "12 kcal"),
    images: ["/food/oil-spoon.webp"],
    imageLabels: ["1 gram of fat"],
    correct: "c",
    explanation: "Fat gives about 9 kcal per gram, more than twice carbohydrate or protein (about 4 each). That's why a little oil adds a lot of energy.",
  },
  {
    id: "A3",
    kc: "storage",
    type: "choice",
    prompt: "Which of these vitamins does the body store in body fat?",
    options: o("Vitamin D", "Vitamin C", "Folate (a B vitamin)", "None; vitamins are never stored"),
    images: ["/food/vitamins.webp"],
    correct: "a",
    explanation: "Vitamin D is fat-soluble, so the body keeps some in body fat and can draw on it later. Vitamin C and most B vitamins (like folate) are water-soluble and aren't stored much.",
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
    kc: "multi_roles",
    type: "choice",
    prompt: "Sam's lunch is white rice and steamed vegetables. Sam wants ONE addition that adds both protein and fiber. Which is best?",
    options: oi(["Black beans", "black-beans"], ["Grilled chicken breast", "chicken"], ["A hard-boiled egg", "egg"], ["A slice of white bread", "bread"]),
    correct: "a",
    explanation: "Beans play two roles at once: protein and fiber. Chicken and egg bring protein but no fiber; white bread brings little of either.",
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
    kc: "fat_types",
    type: "choice",
    prompt: "Which of these is mostly unsaturated fat?",
    options: oi(["Grass-fed butter", "butter"], ["Cheddar cheese", "cheddar"], ["Ghee (clarified butter)", "ghee"], ["Peanut oil", "peanut-oil"]),
    correct: "d",
    explanation: "Peanut oil is liquid at room temperature and mostly unsaturated. Butter, cheddar and ghee are solid at room temperature and mostly saturated.",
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
    kc: "energy_density",
    type: "choice",
    prompt: "Which two give about the same energy per gram?",
    options: o("Carbohydrate and fat", "Protein and fat", "Fiber and fat", "Carbohydrate and protein"),
    images: ["/food/bread.webp", "/food/chicken.webp", "/food/olive-oil.webp"],
    imageLabels: ["Carbohydrate", "Protein", "Fat"],
    correct: "d",
    explanation: "Carbohydrate and protein each give about 4 kcal per gram. Fat gives about 9, more than twice as much.",
  },
  {
    id: "B3",
    kc: "storage",
    type: "choice",
    prompt: "Which of these do you need from food most days, because extra mostly leaves in urine?",
    options: o("Vitamin A", "Vitamin K", "Vitamin E", "Vitamin C"),
    images: ["/food/vitamins.webp"],
    correct: "d",
    explanation: "Vitamin C is water-soluble: the body doesn't store much, and extra leaves in urine, so you need some most days. Vitamins A, K and E are fat-soluble and can be stored.",
  },
  {
    id: "B4",
    kc: "protein_spread",
    type: "choice",
    prompt: "Taylor, a vegetarian runner, eats about: breakfast 35 g protein (Greek yogurt and oats), lunch 5 g (a green salad), dinner 40 g. What is the best change?",
    options: o("Add a protein shake before bed", "Make breakfast even bigger", "Add protein at lunch", "Nothing, since the day's total is high"),
    correct: "c",
    explanation: "Protein isn't saved for later, so muscles get a steady supply when every meal brings some. Taylor's gap is lunch; beans, tofu, eggs or cheese there fill it.",
  },
  {
    id: "B5",
    kc: "multi_roles",
    type: "choice",
    prompt: "Ari wants one snack food that brings both protein and fiber. Which is best?",
    options: oi(["String cheese", "cheese-stick"], ["Roasted chickpeas", "roasted-chickpeas"], ["An apple", "apple"], ["Greek yogurt", "yogurt"]),
    correct: "b",
    explanation: "Chickpeas are a bean: protein and fiber in one food. Cheese and yogurt bring protein but no fiber; an apple brings fiber but almost no protein.",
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
    kc: "fat_types",
    type: "choice",
    prompt: "Which of these is mostly saturated fat?",
    options: oi(["Canola oil", "canola-oil"], ["Coconut oil", "coconut-oil"], ["Walnuts", "walnuts"], ["Avocado", "avocado"]),
    correct: "b",
    explanation: "Coconut oil is an exception among plant oils: it's solid at room temperature and mostly saturated. Canola oil, walnuts and avocado are mostly unsaturated.",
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

/** Item type by position (1-based), the same in both forms: used for subscores in the admin. */
export const ITEM_KIND: Record<number, "factual" | "applied" | "explain"> = {
  1: "applied", 2: "factual", 3: "factual", 4: "applied", 5: "applied",
  6: "applied", 7: "applied", 8: "factual", 9: "explain", 10: "applied",
};
export const kindOf = (id: string) => ITEM_KIND[Number(id.replace(/^[AB]/, ""))];
