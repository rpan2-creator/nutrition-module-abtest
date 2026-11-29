/**
 * What the guide says, and points at, on each learn slide
 * (key = `${lessonId}:${slideIndex}`). Lines only direct attention; they never
 * add content the slide doesn't have or give an answer away. Same for both
 * study versions. Written as I/you (personalization principle).
 */
export const SLIDE_LINES: Record<string, { text: string; target?: string }> = {
  "i1-fuel:0": { text: "Hover over the foods first. What do the ones in each bucket share?", target: '[data-coach="buckets"]' },
  "i1-fuel:1": { text: "Open all four. Watch the speed bar — that's the part people miss.", target: '[data-coach="macros"]' },
  "i1-fuel:2": { text: "Tap where you think nutrients reach your blood. Then follow the spoonful.", target: '[data-coach="journey"]' },
  "i1-fuel:3": { text: "Pick the one you think lasts longest, then test it against another.", target: '[data-coach="fuel"]' },
  "i2-keep:0": { text: "Guess which part is biggest before you flip them.", target: '[data-coach="parts"]' },
  "i2-keep:1": { text: "Go with your gut on each card. You'll find out after you check.", target: '[data-coach="storage"]' },
  "i2-keep:2": { text: "Here's what the two jars mean for what you eat.", target: '[data-coach="keep"]' },
  "i3-partners:0": { text: "Each of these cards has a surprise on the back. Tap them.", target: '[data-coach="micros"]' },
  "i3-partners:1": { text: "This is my favourite one. Add the tea, then move it.", target: '[data-coach="lab"]' },
  "i3-partners:2": { text: "Four pairings worth remembering. Three help, one blocks.", target: '[data-coach="partners"]' },
  "i4-calories:0": { text: "Same number on both sides. Pick one, then look at what's inside.", target: '[data-coach="calories"]' },
  "i4-calories:1": { text: "Quick test: is it liquid or solid at room temperature?", target: '[data-coach="fats"]' },
  "i4-calories:2": { text: "Open each card and hold up your own hand to compare.", target: '[data-coach="hands"]' },
  "i4-calories:3": { text: "Same food, same look. The darker bar is the oil.", target: '[data-coach="plates"]' },
  "i5-life:0": { text: "Same student, same Tuesday. Switch between the two days.", target: '[data-coach="days"]' },
  "i5-life:1": { text: "Not everything you hear is wrong. Some of it is partly right.", target: '[data-coach="claims"]' },
  "w-wrap:0": { text: "Five ideas. You've used every one of them already.", target: '[data-coach="ideas"]' },
};

/** Said a few seconds into a locked slide, so the learner knows how to open Next. */
export const GATE_NUDGE_MS = 6000;

/** Opening line for each lesson. */
export const INTRO: Record<string, string> = {
  "i1-fuel": "Hi, I'm Bo. I'll point things out as you go. Let's start with what happens to food after you eat it.",
  "i2-keep": "Big idea two: how your body spends energy, and what it saves for later.",
  "i3-partners": "Now something most people don't know: eating a nutrient isn't the same as absorbing it.",
  "i4-calories": "Calories next. Same number, very different food.",
  "i5-life": "Last one, and the most real: your actual day.",
  "w-wrap": "You made it. Here's what to take with you.",
};
