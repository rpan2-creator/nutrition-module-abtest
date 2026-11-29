import type { KC } from "./kcs";

/**
 * v3: two parallel 8-item forms. Item n in form A and item n in form B test the
 * same KC with different foods and situations that never appear in the lessons
 * (transfer, not recall). Everyone takes A as the pre-check and B as the
 * post-check. Subscales: items 1 and 3 = facts; 2, 4–7 = principle/transfer;
 * 8 = explanation (0–2, coded by two raters blind to version).
 * Food values are approximate USDA FoodData Central figures for one usual serving.
 */

export interface Option {
  id: string;
  text: string;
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

export const FORM_A: TestItem[] = [
  {
    id: "A1",
    kc: "food_nuance",
    type: "choice",
    prompt: "Which of these gives the most protein in one usual serving?",
    options: o("Unsweetened almond milk, 1 cup", "Oat milk, 1 cup", "Cottage cheese, ½ cup", "Hummus, 2 tablespoons"),
    correct: "c",
    explanation: "Cottage cheese has about 12 g of protein in ½ cup. Almond milk has about 1 g, oat milk about 3 g, and 2 tablespoons of hummus about 2 g. Plant “milks” look like milk but most carry far less protein.",
  },
  {
    id: "A2",
    kc: "real_source",
    type: "choice",
    prompt: "Jordan spreads 2 tablespoons of peanut butter on toast and calls it a high-protein breakfast. Which statement is most accurate?",
    options: o(
      "Right — peanut butter is a protein food, so the breakfast is high in protein",
      "Partly — peanut butter adds some protein (about 7 g), but most of its energy is fat; eggs or Greek yogurt would add much more protein",
      "Wrong — peanut butter has no protein",
      "Right — toast plus peanut butter covers every role a meal needs",
    ),
    correct: "b",
    explanation: "Peanut butter is shelved with protein foods, but 2 tablespoons give about 7 g of protein and 16 g of fat. Judge one portion, not the shelf it sits on.",
  },
  {
    id: "A3",
    kc: "multi_roles",
    type: "multi",
    prompt: "Which of these are meaningful sources of BOTH carbohydrate and protein? Select all that apply.",
    options: o("Lentils", "White rice", "Chicken breast", "Dairy milk", "Chickpeas"),
    correct: ["a", "d", "e"],
    explanation: "Lentils, chickpeas and dairy milk bring both. White rice is mostly carbohydrate with little protein; chicken is protein with no carbohydrate.",
  },
  {
    id: "A4",
    kc: "hidden_energy",
    type: "choice",
    prompt: "Two chicken grain bowls start out the same. Which addition adds the most energy?",
    options: o(
      "An extra fist of grilled vegetables",
      "A drizzle of about 2 tablespoons of olive oil, plus a 16 oz fruit juice on the side",
      "An extra palm of chicken",
      "An extra fist of lettuce",
    ),
    correct: "b",
    explanation: "About 2 tablespoons of oil (≈ 240 kcal) and 16 oz of juice (≈ 220 kcal) add more than the extra chicken (≈ 140 kcal). Oil, sauces and drinks barely change how a meal looks.",
  },
  {
    id: "A5",
    kc: "portion_adjust",
    type: "choice",
    prompt: "Taylor's dinner is 3 fists of pasta in a creamy sauce, with no vegetables. Taylor wants a lighter dinner that still keeps them full. What is the best change?",
    options: o(
      "Skip the pasta and eat only a green salad",
      "Keep the pasta but make it about 1½ fists, use less sauce, and add a fist of vegetables and a palm of chicken",
      "Keep everything and drink a diet soda with it",
      "Keep everything tonight and skip breakfast tomorrow",
    ),
    correct: "b",
    explanation: "Adjusting amounts and adding what's missing (vegetables, protein) makes the meal lighter and still filling. A salad alone is unlikely to keep Taylor full, and skipping a meal makes the next gap longer.",
  },
  {
    id: "A6",
    kc: "needs_timing",
    type: "choice",
    prompt: "Chris ate lunch at 12. He has a lab from 1 to 5, intramural soccer from 6 to 7, and dinner at 8. What would help most?",
    options: o(
      "Nothing until 8, to save room for dinner",
      "A large burger meal at 5:15",
      "A banana and a cheese stick around 5, then dinner at 8",
      "An energy drink at 5:45",
    ),
    correct: "c",
    explanation: "Lunch to dinner is 8 hours, with a game in between. A light carbohydrate-plus-protein snack about an hour before playing fuels the game without a heavy stomach.",
  },
  {
    id: "A7",
    kc: "whole_day",
    type: "multi",
    prompt:
      "Ari's day: black coffee for breakfast; a bagel with cream cheese at 11:30; chips at 4; a big steak, rice and salad at 9 pm. Ari often feels tired in afternoon classes. Which TWO changes would help the whole day most?",
    options: o(
      "Add eggs or Greek yogurt to breakfast",
      "Swap the 4 pm chips for an apple and a cheese stick",
      "Make the 9 pm steak bigger",
      "Cut the rice at dinner",
      "Add a second coffee at 2 pm",
    ),
    correct: ["a", "b"],
    explanation: "Almost all of Ari's protein comes at 9 pm and breakfast is only coffee. Adding protein early and making the afternoon snack carbohydrate plus protein spreads energy through the day; a bigger dinner adds where there is already plenty.",
  },
  {
    id: "A8",
    kc: "causal_justification",
    type: "text",
    prompt:
      "Riley eats a salad with grilled chicken at 11:30 and has basketball practice at 4:30. A friend suggests adding a whole-grain roll to lunch. In one sentence, explain why that could help.",
    placeholder: "Write one sentence.",
    rubric: "1 point: names the role (the roll adds carbohydrate, the body's quick fuel). 1 point: links it to the situation (salad and chicken have little carbohydrate; practice is later in the afternoon).",
    explanation: "Salad and chicken bring fiber and protein but little carbohydrate. The roll adds carbohydrate, the body's quick fuel, which helps Riley have energy for practice later.",
  },
];

export const FORM_B: TestItem[] = [
  {
    id: "B1",
    kc: "food_nuance",
    type: "choice",
    prompt: "Which of these gives the most protein in one usual serving?",
    options: o("Coconut-milk yogurt, 150 g", "Plain skyr (Icelandic yogurt), 150 g", "Cream cheese, 2 tablespoons", "Rice milk, 1 cup"),
    correct: "b",
    explanation: "Skyr is strained like Greek yogurt and has about 15 g of protein in 150 g. Coconut-milk yogurt and rice milk have about 1 g; cream cheese about 2 g.",
  },
  {
    id: "B2",
    kc: "real_source",
    type: "choice",
    prompt: "Alex adds a small handful of almonds to his oatmeal and calls it a high-protein breakfast. Which statement is most accurate?",
    options: o(
      "Right — nuts are a protein food, so the breakfast is high in protein",
      "Partly — almonds add some protein (about 6 g), but most of their energy is fat; milk or Greek yogurt would add much more protein",
      "Wrong — almonds have no protein",
      "Right — oatmeal plus almonds covers every role a meal needs",
    ),
    correct: "b",
    explanation: "A small handful (1 oz) of almonds has about 6 g of protein and 14 g of fat. They add some protein, but they are mostly a fat source.",
  },
  {
    id: "B3",
    kc: "multi_roles",
    type: "multi",
    prompt: "Which of these are meaningful sources of BOTH carbohydrate and protein? Select all that apply.",
    options: o("Kidney beans", "Baked potato", "Salmon", "Plain regular yogurt", "Split peas"),
    correct: ["a", "d", "e"],
    explanation: "Kidney beans, split peas and regular yogurt bring both. A potato is mostly carbohydrate; salmon is protein and fat with no carbohydrate.",
  },
  {
    id: "B4",
    kc: "hidden_energy",
    type: "choice",
    prompt: "Two turkey sandwiches start out the same. Which addition adds the most energy?",
    options: o(
      "An extra cup of berries",
      "A small handful of almonds, plus 2 tablespoons of honey-mustard dressing",
      "An extra boiled egg",
      "An extra fist of steamed broccoli",
    ),
    correct: "b",
    explanation: "Almonds (≈ 165 kcal) and 2 tablespoons of honey-mustard dressing (≈ 130 kcal) add more than an egg (≈ 70 kcal), berries or broccoli. Small, dense foods and sauces carry a lot of energy.",
  },
  {
    id: "B5",
    kc: "portion_adjust",
    type: "choice",
    prompt: "Morgan's takeout lunch is 3 fists of fried rice, nothing else. Morgan wants a lighter lunch that still lasts until the evening. What is the best change?",
    options: o(
      "Skip lunch and have a bigger dinner",
      "Eat about half the fried rice and add a fist of steamed vegetables and an egg or a palm of tofu",
      "Eat all of it, then go for a long walk",
      "Swap it for a large fruit smoothie",
    ),
    correct: "b",
    explanation: "Adjusting the amount and adding the missing roles (vegetables, protein) keeps the meal filling. Skipping lunch or swapping to a smoothie leaves out protein and makes the afternoon harder.",
  },
  {
    id: "B6",
    kc: "current_vs_target",
    type: "choice",
    prompt: "Dana usually skips breakfast and eats a big lunch at 1. Today she has an exam at 9 am and swim practice at 3 pm. Which plan fits today best?",
    options: o(
      "Keep her usual pattern; it works for her",
      "Eat a breakfast with carbohydrate and protein before the exam, a normal lunch, and a light snack about an hour before swimming",
      "Skip lunch so she swims light",
      "Eat a big lunch at 2:30, right before practice",
    ),
    correct: "b",
    explanation: "Her usual pattern doesn't fit today: the exam needs fuel in the morning, and a big meal right before swimming sits heavily. What she usually does is not the same as what today calls for.",
  },
  {
    id: "B7",
    kc: "whole_day",
    type: "multi",
    prompt:
      "Kai's day: cereal with almond milk at 7; no lunch; an energy drink at 3; training at 5; a large pasta-and-chicken dinner at 7:30. Which TWO changes would help the whole day most?",
    options: o(
      "Add yogurt or eggs to breakfast",
      "Eat a lunch with carbohydrate and protein around noon",
      "Make the dinner pasta bigger",
      "Cut the cereal at breakfast",
      "Add a protein shake after dinner",
    ),
    correct: ["a", "b"],
    explanation: "Kai trains after a long gap with almost no protein before dinner. Adding protein at breakfast and eating lunch fills the gaps where they are; adding more at night piles it where there is already plenty.",
  },
  {
    id: "B8",
    kc: "causal_justification",
    type: "text",
    prompt:
      "Before a 9 am exam that runs until noon, Jess usually eats only a banana. A friend suggests adding a cup of Greek yogurt. In one sentence, explain why that could help.",
    placeholder: "Write one sentence.",
    rubric: "1 point: names the role (Greek yogurt adds protein, which digests slower and keeps you full). 1 point: links it to the situation (a banana alone is mostly carbohydrate; the exam runs a long morning).",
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
