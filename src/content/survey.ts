/** The short survey everyone answers on one screen right after the post-check. */
export type SurveyQ = { id: string; text: string; scale: "effort" | "agree" };

export const SURVEY: SurveyQ[] = [
  { id: "S1", text: "How much mental effort did the module take?", scale: "effort" },
  { id: "S2", text: "The module was easy to use.", scale: "agree" },
  { id: "S3", text: "The activities helped me understand the ideas.", scale: "agree" },
  { id: "S4", text: "The steps after each activity helped me think about why the answer was right.", scale: "agree" },
  { id: "S5", text: "I feel confident I could use what I learned when choosing a real meal.", scale: "agree" },
  { id: "S6", text: "I enjoyed working through the module.", scale: "agree" },
];
export const SURVEY_FEEDBACK_ID = "S7";

export const SCALES: Record<SurveyQ["scale"], string[]> = {
  effort: ["Very low", "Low", "Moderate", "High", "Very high"],
  agree: ["Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree"],
};
