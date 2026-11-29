"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { Mood } from "@/lib/coach";

/*
  Bo, redrawn: a glazed ceramic rice bowl with a little salmon, egg and
  broccoli on top, stubby arms (the right one holds a spoon to point with),
  feet, and a face with big glossy eyes and real mouth shapes.
  It breathes, blinks, looks at your pointer, waves, talks (mouth shapes
  cycle while speaking), hops when pleased, shakes and sweats when you miss,
  and puts a hand to its chin when thinking.
*/

const INK = "#2e1b12";
const GLAZE_A = "#fbf3e3";
const GLAZE_B = "#e8d6b6";
const RIM = "#c8402a";

export type BoReact = "hop" | "tilt" | "wave" | null;

export function Bowl({
  mood = "neutral",
  talking = false,
  aim = 0,
  react = null,
  pointing = false,
  speaking = false,
  burst = 0,
}: {
  mood?: Mood;
  talking?: boolean;
  aim?: number;
  react?: BoReact;
  pointing?: boolean;
  speaking?: boolean;
  burst?: number;
}) {
  const reduce = useReducedMotion();
  const [blink, setBlink] = useState(false);
  const [mouth, setMouth] = useState(0);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const ref = useRef<SVGSVGElement>(null);
  const uid = `b${useId().replace(/:/g, "")}`;

  useEffect(() => {
    if (reduce) return;
    let t: ReturnType<typeof setTimeout>;
    const loop = () => {
      t = setTimeout(
        () => {
          setBlink(true);
          setTimeout(() => setBlink(false), 110);
          loop();
        },
        2200 + Math.random() * 3200,
      );
    };
    loop();
    return () => clearTimeout(t);
  }, [reduce]);

  // talking: cycle through mouth shapes, a little irregularly, like speech
  useEffect(() => {
    if (!talking || reduce) {
      setMouth(0);
      return;
    }
    let t: ReturnType<typeof setTimeout>;
    const step = () => {
      setMouth(1 + Math.floor(Math.random() * 3));
      t = setTimeout(step, 85 + Math.random() * 90);
    };
    step();
    return () => clearTimeout(t);
  }, [talking, reduce]);

  useEffect(() => {
    if (reduce) return;
    const h = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height * 0.62);
      const d = Math.max(1, Math.hypot(dx, dy));
      const k = Math.min(1, d / 140);
      setLook({ x: (dx / d) * 2.6 * k, y: (dy / d) * 2 * k });
    };
    window.addEventListener("pointermove", h, { passive: true });
    return () => window.removeEventListener("pointermove", h);
  }, [reduce]);

  const rad = (aim * Math.PI) / 180;
  const eyes = pointing ? { x: Math.cos(rad) * 2.6, y: Math.sin(rad) * 2 } : mood === "think" ? { x: 1.8, y: -2 } : look;
  const happy = mood === "happy" || mood === "wow";
  const sad = mood === "encourage";
  const think = mood === "think";
  // right arm (with spoon): points at targets, otherwise rests or lifts
  const rightArm = pointing ? aim - 10 : happy ? -60 : think ? -100 : 20;
  // left arm: waves on "wave", raises when happy, chin when thinking
  const leftWave = react === "wave";

  return (
    <motion.svg
      ref={ref}
      viewBox="0 0 120 120"
      className="h-full w-full overflow-visible"
      aria-hidden
      animate={
        reduce
          ? undefined
          : react === "hop"
            ? { y: [0, -18, 0, -6, 0], scaleY: [1, 1.06, 0.9, 1.02, 1], scaleX: [1, 0.95, 1.08, 0.99, 1] }
            : react === "tilt"
              ? { x: [0, -4, 4, -3, 2, 0], rotate: [0, -6, 6, -4, 2, 0] }
              : { y: 0, rotate: 0, scaleX: 1, scaleY: 1, x: 0 }
      }
      transition={{ duration: react === "tilt" ? 0.6 : 0.75, ease: "easeOut" }}
      style={{ transformOrigin: "50% 92%" }}
    >
      <defs>
        <radialGradient id={`${uid}-glaze`} cx="38%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#fffaf0" />
          <stop offset="55%" stopColor={GLAZE_A} />
          <stop offset="100%" stopColor={GLAZE_B} />
        </radialGradient>
        <linearGradient id={`${uid}-rice`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#efe6d4" />
        </linearGradient>
        <linearGradient id={`${uid}-salmon`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f4a27c" />
          <stop offset="100%" stopColor="#e26a45" />
        </linearGradient>
        <radialGradient id={`${uid}-cheek`}>
          <stop offset="0%" stopColor="#f08a7a" stopOpacity=".75" />
          <stop offset="100%" stopColor="#f08a7a" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* ground shadow */}
      <motion.ellipse cx="60" cy="113" rx="30" ry="4" fill="rgba(46,27,18,.18)" animate={react === "hop" && !reduce ? { rx: [30, 20, 34, 28, 30], opacity: [1, 0.5, 1, 0.9, 1] } : {}} transition={{ duration: 0.75 }} />

      {/* feet */}
      <g fill="#d9c29b" stroke={INK} strokeWidth="1.8">
        <ellipse cx="47" cy="108.5" rx="7" ry="3.6" />
        <ellipse cx="73" cy="108.5" rx="7" ry="3.6" />
      </g>

      {/* breathing body */}
      <motion.g animate={reduce ? undefined : { scaleY: [1, 1.025, 1], scaleX: [1, 0.99, 1] }} transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }} style={{ transformOrigin: "60px 106px", transformBox: "view-box" }}>
        {/* left arm (behind bowl) */}
        <motion.g
          animate={leftWave && !reduce ? { rotate: [14, 95, 60, 110, 70, 14] } : { rotate: think ? 100 : happy ? 75 : 14 }}
          transition={leftWave ? { duration: 1.2 } : { type: "spring", stiffness: 160, damping: 12 }}
          style={{ transformOrigin: "21px 70px", transformBox: "view-box" }}
        >
          <path d="M21 70 q-12 6 -16 16" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          <path d="M21 70 q-12 6 -16 16" fill="none" stroke="#f0dcbc" strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="5" cy="86" r="4.2" fill="#f0dcbc" stroke={INK} strokeWidth="1.8" />
        </motion.g>

        {/* what's in the bowl */}
        <g>
          <path d="M18 52 C 22 30, 98 30, 102 52 Z" fill={`url(#${uid}-rice)`} stroke={INK} strokeWidth="1.8" />
          {[30, 40, 52, 64, 76, 88, 36, 58, 82].map((x, i) => (
            <ellipse key={i} cx={x} cy={i < 6 ? 44 - (i % 2) * 3 : 38} rx="2.4" ry="1.2" fill="#fff" stroke="#e6dac3" strokeWidth=".6" transform={`rotate(${(i * 37) % 60 - 30} ${x} 40)`} />
          ))}
          {/* salmon */}
          <path d="M34 42 q8 -14 24 -8 q-4 12 -24 8z" fill={`url(#${uid}-salmon)`} stroke={INK} strokeWidth="1.6" />
          <path d="M40 38 q6 -2 12 -1 M38 41 q8 -2 15 -2" stroke="#fff" strokeWidth="1.1" opacity=".7" fill="none" strokeLinecap="round" />
          {/* egg */}
          <ellipse cx="74" cy="37" rx="9" ry="7.5" fill="#fffdf6" stroke={INK} strokeWidth="1.6" />
          <circle cx="74" cy="37.5" r="4.3" fill="#f6a623" />
          <circle cx="72.6" cy="36" r="1.2" fill="#fff" opacity=".8" />
          {/* broccoli */}
          <path d="M86 44 l2 -8" stroke="#6b8f3a" strokeWidth="3" strokeLinecap="round" />
          <g fill="#4f7a2b" stroke={INK} strokeWidth="1.2">
            <circle cx="85" cy="33" r="4.4" />
            <circle cx="91" cy="34" r="4" />
            <circle cx="88" cy="29" r="4" />
          </g>
          <circle cx="87" cy="30" r="1.1" fill="#8fb35a" />
          {/* steam */}
          {!reduce &&
            [42, 60, 78].map((x, i) => (
              <motion.path
                key={x}
                d={`M${x} 26 q-4 -6 0 -11 q4 -5 0 -10`}
                fill="none"
                stroke="#b7a58a"
                strokeWidth="1.6"
                strokeLinecap="round"
                animate={{ opacity: [0, 0.55, 0], y: [2, -5, -10] }}
                transition={{ duration: 2.6, repeat: Infinity, delay: i * 0.8 }}
              />
            ))}
        </g>

        {/* the bowl */}
        <path d="M12 52 h96 c0 30 -20 52 -48 52 S 12 82 12 52 z" fill={`url(#${uid}-glaze)`} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M12 52 h96" stroke={INK} strokeWidth="2.2" />
        <path d="M14.5 60 C 30 66, 90 66, 105.5 60" fill="none" stroke={RIM} strokeWidth="3.4" strokeLinecap="round" />
        <path d="M17 66 C 32 71, 88 71, 103 66" fill="none" stroke={RIM} strokeWidth="1.2" strokeLinecap="round" opacity=".55" />
        <path d="M46 104 h28" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M22 70 c3 10 9 18 17 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".8" />

        {/* face */}
        <g>
          {happy && !blink ? (
            <g stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round">
              <path d="M40 80 q5 -6 10 0" />
              <path d="M70 80 q5 -6 10 0" />
            </g>
          ) : (
            <g>
              {[45, 75].map((cx) => (
                <g key={cx}>
                  <ellipse cx={cx} cy="79" rx="6" ry={blink ? 0.6 : mood === "wow" ? 7 : 6.6} fill="#fff" stroke={INK} strokeWidth="1.8" />
                  {!blink && (
                    <g transform={`translate(${eyes.x} ${eyes.y})`} style={{ transition: "transform .15s ease-out" }}>
                      <circle cx={cx} cy="79.6" r="3.9" fill="#5a3a24" />
                      <circle cx={cx} cy="79.6" r="2.3" fill={INK} />
                      <circle cx={cx + 1.4} cy="78" r="1.3" fill="#fff" />
                      <circle cx={cx - 1.2} cy="81.4" r=".6" fill="#fff" opacity=".8" />
                    </g>
                  )}
                </g>
              ))}
            </g>
          )}
          {/* brows */}
          <motion.path
            animate={{ d: sad ? "M38 70 q6 -4 12 1 M70 71 q6 -5 12 -1" : think ? "M38 71 q6 -2 12 0 M70 68 q6 -4 12 2" : mood === "wow" ? "M38 67 q6 -4 12 0 M70 67 q6 -4 12 0" : "M38 70 q6 -3 12 0 M70 70 q6 -3 12 0" }}
            stroke={INK}
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="34" cy="89" r="6" fill={`url(#${uid}-cheek)`} opacity={happy ? 1 : 0.6} />
          <circle cx="86" cy="89" r="6" fill={`url(#${uid}-cheek)`} opacity={happy ? 1 : 0.6} />
          {/* mouth */}
          {mouth === 1 ? (
            <ellipse cx="60" cy="91" rx="4" ry="3" fill="#7a2b1c" />
          ) : mouth === 2 ? (
            <path d="M54 89 q6 7 12 0 q-6 2 -12 0z" fill="#7a2b1c" stroke={INK} strokeWidth="1" />
          ) : mouth === 3 ? (
            <ellipse cx="60" cy="91.5" rx="2.6" ry="3.4" fill="#7a2b1c" />
          ) : happy ? (
            <g>
              <path d="M52 88 q8 10 16 0 z" fill="#7a2b1c" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
              <path d="M55 91.5 q5 3 10 0" fill="#e86a5a" />
            </g>
          ) : think ? (
            <path d="M55 91 q5 -2 10 1" stroke="#7a2b1c" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          ) : sad ? (
            <path d="M54 92 q6 -4 12 0" stroke="#7a2b1c" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          ) : (
            <path d="M54 89 q6 5 12 0" stroke="#7a2b1c" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          )}
        </g>

        {/* right arm with the spoon (in front) */}
        <motion.g initial={false} animate={{ rotate: rightArm }} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 170, damping: 11 }} style={{ transformOrigin: "100px 70px", transformBox: "view-box" }}>
          <path d="M100 70 q10 2 16 0" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          <path d="M100 70 q10 2 16 0" fill="none" stroke="#f0dcbc" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M116 70 h14" stroke={INK} strokeWidth="4.6" strokeLinecap="round" />
          <path d="M116 70 h14" stroke="#cfd4d6" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="135.5" cy="70" rx="6.6" ry="4.4" fill="#e3e7e8" stroke={INK} strokeWidth="1.8" />
          <ellipse cx="134" cy="68.6" rx="2.4" ry="1.2" fill="#fff" />
          <circle cx="116" cy="70" r="4.3" fill="#f0dcbc" stroke={INK} strokeWidth="1.8" />
        </motion.g>
      </motion.g>

      {/* thinking dots */}
      <AnimatePresence>
        {think && !reduce && (
          <motion.g key="dots" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {[0, 1, 2].map((k) => (
              <motion.circle key={k} cx={98 + k * 7} cy={18 - k * 5} r={2 + k * 0.8} fill="#fffaf1" stroke={INK} strokeWidth="1.2" animate={{ y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 1, delay: k * 0.15 }} />
            ))}
          </motion.g>
        )}
      </AnimatePresence>

      {/* sweat drop on a miss */}
      <AnimatePresence>
        {react === "tilt" && !reduce && (
          <motion.path key="sweat" d="M100 46 q4 6 0 9 q-4 -3 0 -9z" fill="#8cc4e8" stroke={INK} strokeWidth="1" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 4 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} />
        )}
      </AnimatePresence>

      {/* voice waves */}
      <AnimatePresence>
        {speaking && !reduce && (
          <motion.g key="waves" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {[0, 1, 2].map((k) => (
              <motion.path key={k} d={`M${6 - k * 6} ${52 - k * 4}q-${5 + k * 2} ${10 + k * 4} 0 ${20 + k * 8}`} fill="none" stroke={RIM} strokeWidth="2.4" strokeLinecap="round" animate={{ opacity: [0, 0.9, 0] }} transition={{ duration: 1.1, repeat: Infinity, delay: k * 0.18 }} />
            ))}
          </motion.g>
        )}
      </AnimatePresence>

      {/* confetti when pleased */}
      <AnimatePresence>
        {burst > 0 && !reduce && (
          <motion.g key={`burst-${burst}`} initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 1.2, delay: 0.6 }}>
            {[
              [-10, 10, "#e9b949", 0],
              [60, -18, RIM, 1],
              [128, 12, "#4f7a2b", 0],
              [22, -8, "#8f1d3a", 1],
              [100, -10, "#4a6fa5", 0],
              [-2, 44, "#e26a45", 1],
              [124, 46, "#e9b949", 1],
            ].map(([x, y, c, star], k) => (
              <motion.path
                key={k}
                d={star ? "M0-6L1.7-1.7 6 0 1.7 1.7 0 6-1.7 1.7-6 0-1.7-1.7z" : "M-3-1.5h6v3h-6z"}
                fill={c as string}
                initial={{ x: 60, y: 60, scale: 0, rotate: 0 }}
                animate={{ x: x as number, y: y as number, scale: [0, 1.5, 1], rotate: 180 }}
                transition={{ duration: 0.7, ease: "easeOut", delay: k * 0.03 }}
              />
            ))}
          </motion.g>
        )}
      </AnimatePresence>
    </motion.svg>
  );
}
