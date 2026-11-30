"use client";

import { useEffect, useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { IDEA_SCENES } from "@/components/home/BigIdeas";

const F = (id: string) => `/food/${id}.webp`;

/** Hero foods per idea, placed around the giant word: [img, left%, top%, width(vw cap px), depth]. */
const ART: Record<number, [string, number, number, number, number][]> = {
  0: [
    [F("milk"), 50, 50, 210, 1],
    [F("black-beans"), 18, 30, 170, 0.5],
    [F("salmon"), 82, 34, 200, 0.7],
    [F("bell-pepper"), 82, 76, 120, 0.4],
  ],
  1: [
    [F("oatmeal"), 50, 50, 300, 1],
    [F("orange"), 16, 28, 150, 0.5],
    [F("egg"), 84, 30, 130, 0.7],
    [F("peanut-butter"), 82, 76, 120, 0.4],
  ],
  2: [
    [F("salmon"), 64, 46, 260, 1],
    [F("water"), 30, 52, 170, 0.6],
    [F("orange"), 18, 24, 130, 0.4],
    [F("egg"), 86, 72, 120, 0.5],
  ],
  3: [
    [F("almonds"), 32, 48, 220, 1],
    [F("chocolate"), 68, 46, 220, 0.8],
    [F("olive-oil"), 14, 24, 120, 0.4],
    [F("avocado"), 86, 72, 140, 0.5],
  ],
  4: [
    ["/art/jamie-run.webp", 52, 52, 230, 1],
    [F("water"), 20, 30, 120, 0.5],
    [F("banana"), 82, 28, 150, 0.6],
    [F("sandwich"), 84, 74, 150, 0.4],
  ],
};

export const LEARN_POINTS: Record<number, string[]> = {
  0: ["The four buckets, and foods that play several roles", "Energy per gram: 4, 4 and 9", "What vitamins, minerals, unsaturated fat and creatine do, and where to find them"],
  1: ["The journey of a bite through your body", "Four levers that slow a meal down so it lasts", "Fiber's two jobs"],
  2: ["The three ways your body spends energy, and what a practice day changes", "Why protein needs spreading across the day", "Which vitamins are stored, and which leave"],
  3: ["Same calories, very different nutrients, and two kinds of fat", "Sizing portions with your hand", "Energy you can't see: oil, sauce and drinks"],
  4: ["Timing meals around class and practice", "Water, supplements, and claims you hear on campus", "Planning a whole day, then helping Lee"],
};

export function ChapterOpener({ idx, title, minutes }: { idx: number; title: string; minutes: number }) {
  const s = IDEA_SCENES[idx];
  const reduce = !!useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 18 });
  const sy = useSpring(my, { stiffness: 60, damping: 18 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const wordY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 120]);
  const artY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -80]);
  useEffect(() => {
    if (reduce) return;
    const h = (e: PointerEvent) => {
      mx.set(e.clientX / window.innerWidth - 0.5);
      my.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener("pointermove", h, { passive: true });
    return () => window.removeEventListener("pointermove", h);
  }, [mx, my, reduce]);

  return (
    <div ref={ref} className="relative overflow-hidden rounded-[36px]" style={{ background: s.bg, color: s.fg }}>
      <div className="grain absolute inset-0 opacity-50" />
      <div className="relative h-[clamp(300px,44vw,460px)]">
        <motion.p
          aria-hidden
          className="font-giant pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[clamp(110px,19vw,300px)]"
          style={{ y: wordY }}
          initial={{ opacity: 0, scale: 1.15, letterSpacing: "0.04em" }}
          animate={{ opacity: 0.95, scale: 1, letterSpacing: "-0.04em" }}
          transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {s.word}
        </motion.p>
        <motion.div className="absolute inset-0" style={{ y: artY }}>
          {ART[idx].map(([src, l, t, w, depth], i) => (
            <Floating key={src} src={src} l={l} t={t} w={w} depth={depth} i={i} sx={sx} sy={sy} reduce={reduce} />
          ))}
        </motion.div>
      </div>
      <div className="relative grid gap-4 px-6 pb-7 sm:grid-cols-[1.1fr_1fr] sm:items-end sm:px-9">
        <div>
          <p className="text-[13px] font-semibold" style={{ color: s.accent }}>
            Big idea {s.n} of 5 · about {minutes} min
          </p>
          <h1 id="lesson-title" className="font-display mt-1 text-[clamp(34px,4.6vw,60px)] font-bold leading-[0.95]">
            {title}
          </h1>
        </div>
        <ul className="grid gap-1.5">
          {LEARN_POINTS[idx].map((p, i) => (
            <motion.li key={p} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 + i * 0.12 }} className="flex items-start gap-2 text-[14.5px] leading-snug">
              <span className="mt-[3px] grid h-4 w-4 shrink-0 place-items-center rounded-full text-[10px] font-bold" style={{ background: s.accent, color: s.bg }}>
                {i + 1}
              </span>
              {p}
            </motion.li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Floating({ src, l, t, w, depth, i, sx, sy, reduce }: { src: string; l: number; t: number; w: number; depth: number; i: number; sx: ReturnType<typeof useSpring>; sy: ReturnType<typeof useSpring>; reduce: boolean }) {
  const x = useTransform(sx, (v) => v * -60 * depth);
  const y = useTransform(sy, (v) => v * -40 * depth);
  return (
    <motion.div className="absolute" style={{ left: `${l}%`, top: `${t}%`, x, y }}>
      <motion.img
        src={src}
        alt=""
        className="illus max-w-none -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow-[0_22px_22px_rgba(46,27,18,.25)]"
        style={{ width: `min(${(w / 1280) * 100 * 1.2}vw, ${w}px)` }}
        initial={{ y: -300, rotate: -30 + i * 20, opacity: 0 }}
        animate={reduce ? { y: 0, rotate: 0, opacity: 1 } : { y: [-300, 0, -10, 0], rotate: [-30 + i * 20, 4, 0], opacity: 1 }}
        transition={{ delay: 0.15 + i * 0.12, duration: 1.1, ease: "easeOut" }}
        whileHover={{ scale: 1.08, rotate: -4 }}
      />
    </motion.div>
  );
}
