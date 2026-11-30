/**
 * What the guide says, and points at, on each learn slide
 * (key = `${lessonId}:${slideIndex}`). Lines only direct attention; they never
 * add content the slide doesn't have or give an answer away. Same for both
 * study versions. Written as I/you (personalization principle).
 */
export const SLIDE_LINES: Record<string, { text: string; target?: string; nudge?: string; done?: string }> = {
  "i1-inside:0": { text: "Let's start inside the food. Hover over each bucket first. What do the foods in it have in common?", target: '[data-coach="buckets"]', nudge: "Try opening one bucket. Did you guess its foods right?", done: "Notice how beans and milk turned up in more than one bucket. Keep that in mind." },
  "i1-inside:1": { text: "Fat brings more than twice the energy per gram. Open all four and compare.", target: '[data-coach="macros"]', nudge: "Open the one you think brings the most energy first.", done: "Four, four and nine. You'll use those numbers in a minute." },
  "i1-inside:2": { text: "These jars hold small nutrients with big jobs. Which one have you heard of, but never knew what it does?", target: '[data-coach="shelf"]', nudge: "Open a jar you know nothing about. That's the fun one.", done: "Nice. Your nutrient guide has all of these, any time you need them." },
  "i1-inside:3": { text: "Your turn. Drag a tag onto each row, then pick the biggest.", target: '[data-coach="p1"]', nudge: "Start with fat. How much energy does one gram bring?", done: "That's a label, read on your own." },
  "i2-last:0": { text: "Before you follow the spoonful, guess: where do nutrients reach your blood?", target: '[data-coach="journey"]', nudge: "Tap the spot you think it is. A guess is fine.", done: "So where food waits, and for how long, decides how long a meal lasts." },
  "i2-last:1": { text: "Flip one switch at a time. Which change makes the biggest difference to the curve?", target: '[data-coach="slow"]', nudge: "Try swapping the juice first, and watch the line.", done: "Same carbohydrate, slower arrival, longer energy. That's the whole idea." },
  "i2-last:2": { text: "Same energy in both. Which would keep you full longer, and why?", target: '[data-coach="fiber"]' },
  "i2-last:3": { text: "Your turn. For each pair, look for one of the levers you just tried.", target: '[data-coach="p2"]', nudge: "Ask yourself: is it whole, whole grain, or does it have a partner?", done: "You spotted the levers." },
  "i3-need:0": { text: "Before you flip them, guess which part uses the most energy.", target: '[data-coach="parts"]', nudge: "Flip the card you think is biggest.", done: "Basal metabolism is the biggest part, and it barely changes from day to day." },
  "i3-need:1": { text: "Your turn. What does a soccer practice change for Maya?", target: '[data-coach="p3"]', nudge: "Drag the practice onto the part that depends on what Maya does.", done: "That's how a practice day changes what you need." },
  "i3-need:2": { text: "Slide some protein to the earlier meals, and watch the green line.", target: '[data-coach="spread"]', nudge: "Move the slider a little at a time.", done: "Now every meal feeds the muscles. That's why we spread it." },
  "i3-need:3": { text: "One of these vitamins stays, one leaves. Which is which?", target: '[data-coach="keep"]', nudge: "Flip vitamin C first.", done: "So what leaves, you need often." },
  "i4-plate:0": { text: "Same number on both sides. Pick the one you'd guess keeps you fuller, then look inside.", target: '[data-coach="calories"]', nudge: "Tap a pair to compare them.", done: "Same calories, very different food." },
  "i4-plate:1": { text: "Guess which one has more, then check the number.", target: '[data-coach="pairs"]' },
  "i4-plate:2": { text: "Is it liquid or solid at room temperature? That's your quick test.", target: '[data-coach="fats"]', nudge: "Start with olive oil. Liquid or solid?", done: "Liquid fats, like oils and nuts, are the ones to choose more often." },
  "i4-plate:3": { text: "Open each card, and hold up your own hand to compare.", target: '[data-coach="hands"]', nudge: "Try the fist first. It's about a cup.", done: "Your hand is a measuring cup you always have." },
  "i4-plate:4": { text: "Your turn. Count the hands, then pick the amount.", target: '[data-coach="portions"]', nudge: "Two fists. What does one fist hold?", done: "Count, then multiply. That's it." },
  "i4-plate:5": { text: "These two plates look the same. Where's the difference hiding?", target: '[data-coach="plates"]' },
  "i5-live:0": { text: "Jamie's day isn't working yet. Add meals where you think Jamie should eat, and watch Jamie change.", target: '[data-coach="sim"]', nudge: "Try dragging a card onto Jamie's day. Where is the longest gap?", done: "No warnings. Jamie has fuel for class and practice." },
  "i5-live:1": { text: "Switch on a few things and watch the bottle. Then tap the foods. Some carry more water than you'd think.", target: '[data-coach="water"]', nudge: "Tap a food to see how much water it holds.", done: "Water comes from food too. Spread your drinks through the day." },
  "i5-live:2": { text: "Flip each card. Which of these can a supplement really do?", target: '[data-coach="supps"]', nudge: "Flip one more card.", done: "Food first. A supplement only fills a gap a doctor has found." },
  "i5-live:3": { text: "Not everything you hear is wrong. Some of it is partly right.", target: '[data-coach="claims"]', nudge: "Pick true, partly true, or false. Then read why.", done: "You checked every claim with an idea from earlier. That's the skill." },
  "w-wrap:0": { text: "Five ideas. You've used every one of them already.", target: '[data-coach="ideas"]' },
};

/** Said a few seconds into a locked slide, so the learner knows how to open Next. */
export const GATE_NUDGE_MS = 15000;

/** Opening line for each lesson. */
export const INTRO: Record<string, string> = {
  "i1-inside": "Hi, I'm Bo. I'll walk with you. Let's start with what's inside your food.",
  "i2-last": "Big idea two: why some meals keep you going, and others fade fast.",
  "i3-need": "Big idea three: what your body uses right away, what it saves, and how a practice day changes things.",
  "i4-plate": "Big idea four: how much is on the plate. Same calories, very different food.",
  "i5-live": "Last one. Let's put it all together for a real day.",
  "w-wrap": "You made it. Here's what to take with you.",
};

/** Bo's opening line when a task appears. */
export const TASK_INTRO: Record<string, string> = {
  T1: "Jamie needs help with the shelf. Remember, one food can go in more than one bucket.",
  E1: "Jamie's exam is three hours long. Build a breakfast that lasts until noon.",
  E2: "Alex is hungry by ten. Look at where his protein comes from.",
  E4: "Riley wants a lighter lunch that still lasts. Change amounts, not roles.",
  "T-day": "Now the whole day. Think about when Jamie last ate, and what's coming next.",
  E5: "Lee heard some advice from a teammate. Is it right for Lee's day?",
};
