/**
 * What the guide says, and points at, on each learn slide
 * (key = `${lessonId}:${slideIndex}`). Lines only direct attention; they never
 * add content the slide doesn't have or give an answer away. Same for both
 * study versions. Written as I/you (personalization principle).
 */
export const SLIDE_LINES: Record<string, { text: string; target?: string }> = {
  "i1-inside:0": { text: "Hover over the foods first. What do the ones in each bucket have in common?", target: '[data-coach="buckets"]' },
  "i1-inside:1": { text: "Open all four. Watch how much energy one gram of fat brings.", target: '[data-coach="macros"]' },
  "i1-inside:2": { text: "Tap a jar. Each one shows what it does, and where to find it.", target: '[data-coach="shelf"]' },
  "i1-inside:3": { text: "Your turn. Drag a tag onto each row, then pick the biggest.", target: '[data-coach="p1"]' },
  "i2-last:0": { text: "Tap where you think nutrients reach your blood. Then follow the spoonful.", target: '[data-coach="journey"]' },
  "i2-last:1": { text: "Flip a switch and watch the curve. Which one makes the biggest difference?", target: '[data-coach="slow"]' },
  "i2-last:2": { text: "Same energy in both. Which would fill you up more?", target: '[data-coach="fiber"]' },
  "i2-last:3": { text: "Your turn. Use the levers you just tried.", target: '[data-coach="p2"]' },
  "i3-need:0": { text: "Guess which part is biggest before you flip them.", target: '[data-coach="parts"]' },
  "i3-need:1": { text: "Only change the blocks that really change on a practice day.", target: '[data-coach="p3"]' },
  "i3-need:2": { text: "Slide some protein to the earlier meals, and watch the muscle line.", target: '[data-coach="spread"]' },
  "i3-need:3": { text: "Flip both cards. One stays, one leaves.", target: '[data-coach="keep"]' },
  "i3-need:4": { text: "Slide the color, then tap the foods.", target: '[data-coach="water"]' },
  "i4-plate:0": { text: "Same number on both sides. Pick one, then look inside.", target: '[data-coach="calories"]' },
  "i4-plate:1": { text: "Open each card, and hold up your own hand to compare.", target: '[data-coach="hands"]' },
  "i4-plate:2": { text: "Your turn. Drag each food onto a hand.", target: '[data-coach="p4"]' },
  "i4-plate:3": { text: "Same food, same look. The difference is the oil.", target: '[data-coach="plates"]' },
  "i5-live:0": { text: "Drag the meals around. I'll tell you when a warning clears.", target: '[data-coach="sim"]' },
  "i5-live:1": { text: "Not everything you hear is wrong. Some of it is partly right.", target: '[data-coach="p5"]' },
  "w-wrap:0": { text: "Five ideas. You've used every one of them already.", target: '[data-coach="ideas"]' },
};

/** Said a few seconds into a locked slide, so the learner knows how to open Next. */
export const GATE_NUDGE_MS = 6000;

/** Opening line for each lesson. */
export const INTRO: Record<string, string> = {
  "i1-inside": "Hi, I'm Bo. I'll walk with you. Let's start with what's inside your food.",
  "i2-last": "Big idea two: why some meals keep you going, and others fade fast.",
  "i3-need": "Big idea three: what your body uses right away, what it saves, and how a practice day changes things.",
  "i4-plate": "Big idea four: how much is on the plate. Same calories, very different food.",
  "i5-live": "Last one. Let's put it all together for a real day.",
  "w-wrap": "You made it. Here's what to take with you.",
};
