/**
 * What the guide says, and points at, on each learn slide
 * (key = `${lessonId}:${slideIndex}`). Lines only direct attention; they never
 * add content the slide doesn't have. Same for both study versions.
 */
export const SLIDE_LINES: Record<string, { text: string; target?: string }> = {
  "p1-names:0": { text: "Guess first, then check. Most people get at least one of these wrong.", target: '[data-coach="pairs"]' },
  "p1-names:1": { text: "Look at the peanut butter: shelved as protein, mostly fat.", target: '[data-coach="roles"]' },
  "p2-amount:0": { text: "Open each card and compare it with your own hand.", target: '[data-coach="hands"]' },
  "p2-amount:1": { text: "Same food, same look. The darker bar is the oil.", target: '[data-coach="plates"]' },
  "p2-amount:2": { text: "Start at the top. Removing a food comes last.", target: '[data-coach="ladder"]' },
  "p3-today:0": { text: "Tap the cards. Which part do you think is biggest?", target: '[data-coach="parts"]' },
  "p3-today:1": { text: "Compare the two days, then check your answer.", target: '[data-coach="needs"]' },
  "p3-today:2": { text: "Two questions decide it: how long since you ate, and what's next.", target: '[data-coach="when"]' },
  "p4-fix:0": { text: "Follow the four questions in order.", target: '[data-coach="four"]' },
  "p4-fix:1": { text: "Your turn: questions 3 and 4.", target: '[data-coach="faded"]' },
  "p4-day:0": { text: "Keep these three questions in mind for the next task.", target: '[data-coach="daycheck"]' },
};

/** Said a few seconds into a locked slide, so the learner knows how to open Next. */
export const GATE_NUDGE_MS = 6000;

/** Opening line for each lesson. */
export const INTRO: Record<string, string> = {
  "p1-names": "Hi, I'm Bo. I'll point things out as you go. First: what's really in a food.",
  "p2-amount": "Now: how much is on the plate, including what you can't see.",
  "p3-today": "Same food, different day. Let's see what today calls for.",
  "p4-fix": "Time to put it together on real situations.",
  "p4-day": "One more step back: the whole day.",
  "w-checklist": "That's everything. Here's what to take with you.",
};
