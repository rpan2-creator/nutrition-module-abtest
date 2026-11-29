/** Knowledge components. Every test item and module activity is tagged with one. */
export const KCS = {
  // v4 knowledge components (five big ideas)
  digestion_speed: "What makes a meal digest fast or slow",
  storage: "What the body stores and what it doesn't",
  protein_spread: "Spread protein across the day",
  absorption: "Foods that help or block absorption",
  micronutrient_source: "Where key vitamins and minerals come from",
  calorie_density: "Same calories, different nutrients",
  fat_types: "Unsaturated vs saturated fat",
  claim_check: "Checking nutrition claims",
  hydration: "Water through the day",
  // v3 knowledge components (from the CTA and expert interviews)
  food_nuance: "Same kind of food, different nutrition",
  real_source: "Is it a real source? Judge one portion",
  portion_adjust: "Adjust amounts before removing foods",
  hidden_energy: "Energy you can't see (oil, sauce, drinks)",
  current_vs_target: "What someone does now vs. what should change",
  needs_timing: "Needs depend on the day and what comes next",
  context_tradeoff: "Change a meal for the situation; watch tradeoffs",
  whole_day: "Judge the whole day, not one food",
  // earlier keys, kept so older logs still read
  macro_roles: "Macronutrient roles",
  multi_roles: "Foods with several roles",
  product_diff: "Similar foods, different nutrition",
  carb_amounts: "Carbohydrate in common portions",
  energy_density: "Energy per gram",
  energy_calc: "Energy from a label",
  energy_use: "Daily energy use (BMR, activity)",
  tdee_calc: "Estimating daily energy use",
  bmi_limits: "What BMI can and cannot tell you",
  portion_estimation: "Estimating portions by hand",
  plate_adjust: "Adjusting a plate",
  snack_pairing: "Pairing a snack",
  causal_justification: "Explaining a choice",
  meal_timing: "Eating regularly through the day",
  transfer: "Applying it to a new situation",
} as const;

export type KC = keyof typeof KCS;

export const MACRO = {
  protein: { label: "Protein", color: "var(--protein)" },
  carb: { label: "Carbohydrate", color: "var(--carb)" },
  fat: { label: "Fat", color: "var(--fat)" },
  fiber: { label: "Fiber", color: "var(--fiber)" },
} as const;

export type Macro = keyof typeof MACRO;
