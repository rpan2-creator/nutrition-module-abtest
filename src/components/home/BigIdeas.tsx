"use client";

import { useRef } from "react";
import { motion, MotionValue, useReducedMotion, useScroll, useTransform } from "framer-motion";

/*
  The five big ideas as a scroll story: each scene is a giant word with a
  painted food "doing" the idea in front of it (after the coffee-site
  reference: big type, one hero object, things pouring and colliding).
  The same five ideas, words and art open each chapter of the module.
*/

export const IDEA_SCENES = [
  { n: 1, word: "INSIDE", title: "What's in your food", line: "Most foods play more than one role. Learn to see the carbohydrate, protein, fat and small-but-mighty nutrients inside a meal.", bg: "#efe2cb", fg: "#2e1b12", accent: "#c8402a" },
  { n: 2, word: "LAST", title: "What makes a meal last", line: "Follow one spoonful, then slow it down: why some breakfasts last until noon and others fade by ten.", bg: "#f1d98f", fg: "#2e1b12", accent: "#8f1d3a" },
  { n: 3, word: "NEED", title: "What your body needs", line: "Some nutrients wait in storage, others leave the same day, and a practice day changes what you need.", bg: "#cfd9b6", fg: "#24301a", accent: "#c8402a" },
  { n: 4, word: "PLATE", title: "How much is on the plate", line: "Two snacks, both 200 kcal. One keeps you full for hours. Size a plate with your hand and spot the energy you can't see.", bg: "#f2cdbd", fg: "#3b1f14", accent: "#4f7a2b" },
  { n: 5, word: "LIVE", title: "Real life", line: "Plan a whole day around class and practice, then watch how it plays out.", bg: "#2e1b12", fg: "#f4e7d3", accent: "#e9b949" },
] as const;

const F = (id: string) => `/food/${id}.webp`;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

function Scene({ i, p, reduce }: { i: number; p: MotionValue<number>; reduce: boolean }) {
  const s = IDEA_SCENES[i];
  const N = IDEA_SCENES.length;
  const a = i / N;
  const b = (i + 1) / N;
  // local progress 0→1 across this scene
  const lp = useTransform(p, (v) => clamp((v - a) / (b - a)));
  // each new scene rises over the last one, like a panel sliding up
  const y = useTransform(p, (v) => (i === 0 ? "0%" : `${(1 - clamp((v - (a - 0.05)) / 0.06)) * 100}%`));
  const wordX = useTransform(lp, [0, 1], reduce ? ["0%", "0%"] : ["12%", "-14%"]);
  const captionY = useTransform(lp, [0, 0.25, 0.8, 1], [40, 0, 0, -30]);
  const captionO = useTransform(lp, [0, 0.2, 0.85, 1], [0, 1, 1, 0]);

  return (
    <motion.div className="absolute inset-0 overflow-hidden shadow-[0_-30px_60px_-20px_rgba(46,27,18,.35)]" style={{ y, background: s.bg, color: s.fg, zIndex: i }}>
      <div className="grain absolute inset-0 opacity-50" />
      {/* giant word */}
      <motion.p aria-hidden className="font-giant pointer-events-none absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[clamp(140px,30vw,460px)]" style={{ x: wordX, color: s.fg, opacity: 0.92 }}>
        {s.word}
      </motion.p>
      {/* the hero object for this idea */}
      <div className="absolute inset-0">
        {i === 0 && <InsideArt lp={lp} reduce={reduce} />}
        {i === 1 && <DigestArt lp={lp} reduce={reduce} />}
        {i === 2 && <KeepArt lp={lp} reduce={reduce} />}
        {i === 3 && <CountArt lp={lp} reduce={reduce} />}
        {i === 4 && <LiveArt lp={lp} reduce={reduce} />}
      </div>
      {/* caption */}
      <motion.div className="absolute inset-x-0 bottom-[6vh] mx-auto flex max-w-7xl flex-col items-start gap-3 px-6 sm:bottom-[8vh] sm:flex-row sm:items-end sm:justify-between sm:px-10" style={{ y: captionY, opacity: captionO }}>
        <div>
          <p className="text-[13px] font-semibold" style={{ color: s.accent }}>
            Big idea {s.n} of 5
          </p>
          <p className="font-display mt-1 text-[clamp(28px,3.6vw,52px)] font-bold leading-[0.95]">{s.title}</p>
        </div>
        <p className="max-w-[40ch] text-[16px] leading-relaxed opacity-80">{s.line}</p>
      </motion.div>
    </motion.div>
  );
}

/* 2 · a spoonful pours down through the word */
function DigestArt({ lp, reduce }: { lp: MotionValue<number>; reduce: boolean }) {
  const bowlY = useTransform(lp, [0, 0.35, 1], ["30vh", "0vh", "-4vh"]);
  const bowlR = useTransform(lp, [0, 1], [-14, 8]);
  return (
    <>
      <motion.img src={F("oatmeal")} alt="" className="illus absolute left-1/2 top-[44%] w-[min(46vw,440px)] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_30px_30px_rgba(46,27,18,.25)]" style={{ y: bowlY, rotate: bowlR }} />
      <motion.img src={F("banana")} alt="" className="illus absolute left-[14%] top-[22%] w-[min(18vw,180px)]" style={{ y: useTransform(lp, [0, 1], ["10vh", "-30vh"]), rotate: useTransform(lp, [0, 1], [-20, 30]) }} />
      <motion.img src={F("raspberries")} alt="" className="illus absolute right-[12%] top-[30%] w-[min(14vw,140px)]" style={{ y: useTransform(lp, [0, 1], ["20vh", "-40vh"]), rotate: useTransform(lp, [0, 1], [10, -40]) }} />
      {/* oats pouring like beans from a grinder */}
      {!reduce &&
        Array.from({ length: 18 }).map((_, k) => <Grain key={k} k={k} lp={lp} />)}
    </>
  );
}
function Grain({ k, lp }: { k: number; lp: MotionValue<number> }) {
  const x = (k * 37) % 100;
  const delay = (k % 6) / 10;
  const y = useTransform(lp, (v) => `${((v * 2.2 + delay) % 1) * 90 - 10}vh`);
  const o = useTransform(lp, [0, 0.15, 0.9, 1], [0, 1, 1, 0]);
  return <motion.span className="absolute h-2.5 w-4 rounded-full bg-[#d9b779] shadow-[inset_0_-1px_0_rgba(0,0,0,.15)]" style={{ left: `calc(50% + ${(x - 50) * 0.9}px)`, top: 0, y, opacity: o, rotate: k * 23 }} />;
}

/* 2 · orange (water-soluble) dissolves; salmon (stored) sinks into the jar */
function KeepArt({ lp }: { lp: MotionValue<number>; reduce: boolean }) {
  return (
    <>
      <motion.img src={F("water")} alt="" className="illus absolute left-[28%] top-[50%] w-[min(20vw,200px)] -translate-x-1/2 -translate-y-1/2" style={{ y: useTransform(lp, [0, 0.3], ["30vh", "0vh"]) }} />
      <motion.img src={F("orange")} alt="" className="illus absolute left-[28%] top-[28%] w-[min(16vw,160px)] -translate-x-1/2" style={{ y: useTransform(lp, [0.15, 0.55], ["-50vh", "14vh"]), opacity: useTransform(lp, [0.5, 0.75], [1, 0]), scale: useTransform(lp, [0.5, 0.75], [1, 0.4]) }} />
      <motion.p className="absolute left-[28%] top-[76%] -translate-x-1/2 whitespace-nowrap rounded-full bg-white/70 px-3 py-1 text-[13px] font-semibold" style={{ opacity: useTransform(lp, [0.6, 0.72], [0, 1]) }}>
        Vitamin C: gone by tomorrow
      </motion.p>
      <motion.img src={F("salmon")} alt="" className="illus absolute left-[70%] top-[40%] w-[min(26vw,260px)] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_20px_20px_rgba(46,27,18,.25)]" style={{ y: useTransform(lp, [0.1, 0.45], ["-60vh", "0vh"]), rotate: useTransform(lp, [0.1, 0.45, 1], [-30, 6, 0]) }} />
      <motion.p className="absolute left-[70%] top-[66%] -translate-x-1/2 whitespace-nowrap rounded-full bg-white/70 px-3 py-1 text-[13px] font-semibold" style={{ opacity: useTransform(lp, [0.45, 0.6], [0, 1]) }}>
        Vitamin D: stored for weeks
      </motion.p>
    </>
  );
}

/* 1 · a glass of milk opens up into everything inside it */
function InsideArt({ lp, reduce }: { lp: MotionValue<number>; reduce: boolean }) {
  const chips = [
    { t: "Carbohydrate", c: "#b86e00", x: -1, y: -1 },
    { t: "Protein", c: "#8f1d3a", x: 1, y: -1 },
    { t: "Fat", c: "#8a6d1d", x: -1, y: 1 },
    { t: "Calcium", c: "#4f7a2b", x: 1, y: 1 },
  ];
  return (
    <div className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2">
      <motion.img src={F("milk")} alt="" className="illus absolute max-w-none w-[min(26vw,250px)] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_30px_30px_rgba(46,27,18,.25)]" style={{ y: useTransform(lp, [0, 0.35], ["30vh", "0vh"]), rotate: useTransform(lp, [0, 1], [-6, 4]) }} />
      <motion.img src={F("black-beans")} alt="" className="illus absolute max-w-none w-[min(15vw,150px)] -translate-x-1/2 -translate-y-1/2" style={{ x: "-24vw", y: useTransform(lp, [0, 1], ["16vh", "-6vh"]), rotate: useTransform(lp, [0, 1], [-14, 10]) }} />
      <motion.img src={F("salmon")} alt="" className="illus absolute max-w-none w-[min(17vw,170px)] -translate-x-1/2 -translate-y-1/2" style={{ x: "24vw", y: useTransform(lp, [0, 1], ["-10vh", "8vh"]), rotate: useTransform(lp, [0, 1], [10, -8]) }} />
      {chips.map((c, k) => (
        <Chip key={c.t} c={c} k={k} lp={lp} reduce={reduce} />
      ))}
    </div>
  );
}

function Chip({ c, k, lp, reduce }: { c: { t: string; c: string; x: number; y: number }; k: number; lp: MotionValue<number>; reduce: boolean }) {
  const a = 0.25 + k * 0.04;
  const x = useTransform(lp, [a, a + 0.3], ["0vw", `${c.x * (reduce ? 10 : 13)}vw`]);
  const y = useTransform(lp, [a, a + 0.3], ["0vh", `${c.y * 13}vh`]);
  const opacity = useTransform(lp, [a, a + 0.15, 0.92, 1], [0, 1, 1, 0]);
  return (
    <motion.span className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[14px] font-semibold text-white shadow-lg" style={{ background: c.c, x, y, opacity }}>
      {c.t}
    </motion.span>
  );
}

/* 4 · a balance: same 200 kcal, different fullness */
function CountArt({ lp }: { lp: MotionValue<number>; reduce: boolean }) {
  const tilt = useTransform(lp, [0.2, 0.6], [0, -9]);
  const drop = useTransform(lp, [0, 0.3], ["-60vh", "0vh"]);
  return (
    <div className="absolute left-1/2 top-[48%] w-[min(70vw,720px)] -translate-x-1/2 -translate-y-1/2">
      <motion.div className="relative h-3 rounded-full bg-[#3b1f14]" style={{ rotate: tilt }}>
        <motion.div className="absolute -top-[min(15vw,150px)] left-[6%] w-[min(18vw,180px)]" style={{ y: drop }}>
          <img src={F("almonds")} alt="" className="illus w-full" />
          <p className="mx-auto mt-1 w-fit rounded-full bg-white/80 px-3 py-1 text-center text-[14px] font-semibold">Almonds · 200 kcal</p>
        </motion.div>
        <motion.div className="absolute -top-[min(15vw,150px)] right-[6%] w-[min(18vw,180px)]" style={{ y: useTransform(lp, [0.05, 0.35], ["-60vh", "0vh"]) }}>
          <img src={F("chocolate")} alt="" className="illus w-full" />
          <p className="mx-auto mt-1 w-fit rounded-full bg-white/80 px-3 py-1 text-center text-[14px] font-semibold">Chocolate · 200 kcal</p>
        </motion.div>
      </motion.div>
      <div className="mx-auto h-[min(12vw,120px)] w-3 bg-[#3b1f14]" />
      <div className="mx-auto h-3 w-[min(16vw,160px)] rounded-full bg-[#3b1f14]" />
      <motion.p className="mx-auto mt-4 w-fit rounded-full bg-white/80 px-4 py-1.5 text-center text-[15px] font-semibold" style={{ opacity: useTransform(lp, [0.55, 0.7], [0, 1]) }}>
        Same energy. Twice the protein, four times the fiber.
      </motion.p>
    </div>
  );
}

/* 5 · Jamie runs through the day */
function LiveArt({ lp }: { lp: MotionValue<number>; reduce: boolean }) {
  const x = useTransform(lp, [0, 1], ["-30vw", "30vw"]);
  const sun = useTransform(lp, [0, 1], [-40, 220]);
  return (
    <>
      <motion.div className="absolute left-1/2 top-[18%] h-[min(16vw,150px)] w-[min(16vw,150px)] -translate-x-1/2 rounded-full bg-[#e9b949]/90 blur-[1px]" style={{ rotate: sun, x: useTransform(lp, [0, 1], ["-24vw", "24vw"]), y: useTransform(lp, [0, 0.5, 1], ["8vh", "-4vh", "10vh"]) }} />
      <div className="absolute left-1/2 top-[30%] flex -translate-x-1/2 gap-[min(5vw,48px)]">
        {["oatmeal", "sandwich", "banana", "water", "salmon"].map((f, k) => (
          <DropIn key={f} src={F(f)} k={k} lp={lp} />
        ))}
      </div>
      <motion.img src="/art/jamie-run.webp" alt="" className="illus absolute left-1/2 top-[46%] h-[min(28vh,260px)] -translate-x-1/2 drop-shadow-[0_20px_20px_rgba(0,0,0,.35)]" style={{ x }} />
    </>
  );
}

function DropIn({ src, k, lp }: { src: string; k: number; lp: MotionValue<number> }) {
  const y = useTransform(lp, [k * 0.15, k * 0.15 + 0.15], ["40vh", "0vh"]);
  return <motion.img src={src} alt="" className="illus h-[min(9vw,90px)] w-[min(9vw,90px)] object-contain" style={{ y }} />;
}

export function BigIdeas() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = !!useReducedMotion();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const dot = useTransform(p, (v) => Math.min(4, Math.floor(v * 5)));
  return (
    <section ref={ref} className="relative h-[620vh]" aria-label="The five big ideas">
      <div className="sticky top-0 h-svh overflow-hidden">
        {IDEA_SCENES.map((_, i) => (
          <Scene key={i} i={i} p={p} reduce={reduce} />
        ))}
        {/* progress */}
        <div className="absolute right-5 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-2 sm:right-8">
          {IDEA_SCENES.map((s, i) => (
            <Dot key={s.word} i={i} dot={dot} />
          ))}
        </div>
      </div>
    </section>
  );
}
function Dot({ i, dot }: { i: number; dot: MotionValue<number> }) {
  const h = useTransform(dot, (d) => (d === i ? 28 : 8));
  const o = useTransform(dot, (d) => (d === i ? 1 : 0.35));
  return <motion.span className="block w-2 rounded-full bg-current mix-blend-difference" style={{ height: h, opacity: o, color: "#f4e7d3" }} />;
}
