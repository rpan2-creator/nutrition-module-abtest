"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { FlowHeader, useFlowGuard } from "@/components/Shell";
import { Bowl } from "@/components/BoArt";
import { SCALES, SURVEY, SURVEY_FEEDBACK_ID } from "@/content/survey";
import { flushNow, track } from "@/lib/track";

/*
  The ending, right after the post-check is submitted. Everyone sees the same thing.
  1. A short "post-check submitted" moment.
  2. Bo asks six quick questions on one screen (plus optional feedback). Each answer
     drops one ingredient onto the plate: the same lunch the home page builds.
  3. "Serve my results": the plate lifts, then the results page.
  Answers are saved as events (phase "post", screen "survey", items S1–S7).
*/

const MAROON = "#3b1f14";
const CREAM = "#f4e7d3";
const EASE = [0.3, 0.7, 0.2, 1] as const;
// one ingredient per question, placed on the plate (% of the plate box)
const FOODS = [
  { img: "brown-rice", x: 30, y: 36, s: 34 },
  { img: "salmon", x: 64, y: 34, s: 34 },
  { img: "spinach", x: 28, y: 66, s: 30 },
  { img: "avocado", x: 52, y: 64, s: 27 },
  { img: "egg", x: 72, y: 62, s: 24 },
  { img: "broccoli", x: 48, y: 44, s: 24 },
];
const ACCENTS = ["#c8402a", "#8f1d3a", "#4f7a2b", "#c8402a", "#8f1d3a", "#4f7a2b"];

function Plate({ filled, served, size }: { filled: boolean[]; served: boolean; size: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className="relative" style={{ width: size, height: size }} animate={served && !reduce ? { y: -14, rotate: -3 } : { y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 160, damping: 12 }}>
      <img src="/food/plate.webp" alt="" className="illus absolute inset-0 h-full w-full object-contain" />
      {FOODS.map((f, i) => (
        <AnimatePresence key={f.img}>
          {filled[i] && (
            <motion.img
              src={`/food/${f.img}.webp`}
              alt=""
              className="illus absolute object-contain"
              style={{ left: `${f.x - f.s / 2}%`, top: `${f.y - f.s / 2}%`, width: `${f.s}%`, height: `${f.s}%` }}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: -70, scale: 0.7, rotate: -20 }}
              animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ type: "spring", stiffness: 260, damping: 15 }}
            />
          )}
        </AnimatePresence>
      ))}
      {/* steam once the plate is full */}
      {filled.every(Boolean) &&
        !reduce &&
        [0, 1, 2].map((k) => (
          <motion.span
            key={k}
            aria-hidden
            className="absolute top-[2%] h-8 w-1.5 rounded-full bg-[#f4e7d3]/45"
            style={{ left: `${40 + k * 10}%` }}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: [0, 0.8, 0], y: [6, -16, -26] }}
            transition={{ duration: 2.2, repeat: Infinity, delay: k * 0.5 }}
          />
        ))}
    </motion.div>
  );
}

export default function SurveyPage() {
  const session = useFlowGuard("done");
  const router = useRouter();
  const reduce = useReducedMotion();
  const [intro, setIntro] = useState(true);
  const [ans, setAns] = useState<Record<string, number>>({});
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const missing = SURVEY.filter((q) => !ans[q.id]);
  const done = SURVEY.length - missing.length;
  const filled = SURVEY.map((q) => !!ans[q.id]);
  const full = missing.length === 0;

  useEffect(() => {
    const t = setTimeout(() => setIntro(false), reduce ? 300 : 2100);
    return () => clearTimeout(t);
  }, [reduce]);

  const bo = busy
    ? "Serving it up!"
    : full
      ? "Your plate is full. Add a note if you like, then let's see your results."
      : done === 0
        ? "That was the last check. Before your results: six quick taps about the module. Every answer adds something to the plate."
        : done < 3
          ? "Thanks. There are no right answers here, just pick what's true for you."
          : "Nearly there.";

  async function submit() {
    if (missing.length) {
      setTried(true);
      document.getElementById(`q-${missing[0].id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setBusy(true);
    for (const q of SURVEY) {
      track({ phase: "post", screen: "survey", event_type: "answer", item_id: q.id, response: ans[q.id], correct: null, meta: { survey: true, scale: q.scale, label: SCALES[q.scale][ans[q.id] - 1] } });
    }
    track({ phase: "post", screen: "survey", event_type: "answer", item_id: SURVEY_FEEDBACK_ID, response: text.trim(), correct: null, meta: { survey: true, scale: "text" } });
    flushNow();
    await new Promise((r) => setTimeout(r, reduce ? 300 : 1100));
    router.push("/done");
  }

  if (!session) return <FlowHeader phase="post" />;

  return (
    <>
      <FlowHeader phase="post" right={full ? "Ready" : `${done} of ${SURVEY.length}`} />

      {/* 1 · post-check submitted */}
      <AnimatePresence>
        {intro && (
          <motion.div
            className="fixed inset-0 z-[60] grid place-items-center px-6 text-center"
            style={{ background: MAROON, color: CREAM }}
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.5 } }}
            onClick={() => setIntro(false)}
          >
            <div>
              <svg viewBox="0 0 64 64" className="mx-auto h-20 w-20" aria-hidden>
                <motion.circle cx="32" cy="32" r="29" fill="none" stroke="#e9b949" strokeWidth="3" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, ease: EASE }} />
                <motion.path d="M20 33 l8 8 l16 -17" fill="none" stroke={CREAM} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.55, ease: EASE }} />
              </svg>
              <motion.p className="font-giant mt-6 text-[clamp(44px,8vw,96px)] leading-[0.9]" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75, duration: 0.6, ease: EASE }}>
                Post-check submitted
              </motion.p>
              <motion.p className="mt-4 font-serif text-[17px] italic text-[#e9c9a8]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }}>
                One last thing before your results.
              </motion.p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="mx-auto max-w-6xl px-5 pb-20 pt-8 sm:pt-12">
        {/* 2 · header band in the chapter-opener style */}
        <section className="relative overflow-hidden rounded-[32px] px-6 py-8 sm:px-10 sm:py-10" style={{ background: MAROON, color: CREAM }}>
          <p aria-hidden className="font-giant pointer-events-none absolute -bottom-6 right-2 select-none text-[clamp(80px,16vw,190px)] leading-none opacity-[.08]">
            THANKS
          </p>
          <div className="relative grid items-center gap-6 sm:grid-cols-[1fr_auto]">
            <div>
              <p className="font-serif text-[15px] italic text-[#e9c9a8]">The last step · about 1 minute</p>
              <h1 className="font-giant mt-3 max-w-[14ch] text-[clamp(38px,5.6vw,72px)] leading-[0.92]">A few quick questions about the module</h1>
              <p className="mt-4 max-w-[46ch] text-[16px] leading-relaxed text-[#f4e7d3]/80">There are no right or wrong answers. Your answers don&rsquo;t affect anything.</p>
            </div>
            <div className="justify-self-center sm:justify-self-end">
              <Plate filled={filled} served={busy} size={190} />
            </div>
          </div>
        </section>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_300px]">
          {/* questions */}
          <ol className="grid gap-4">
            {SURVEY.map((q, qi) => {
              const labels = SCALES[q.scale];
              const miss = tried && !ans[q.id];
              const v = ans[q.id];
              return (
                <motion.li
                  key={q.id}
                  id={`q-${q.id}`}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: (reduce ? 0 : 2.1) + qi * 0.06, duration: 0.45, ease: EASE }}
                  className={`scroll-mt-28 rounded-[26px] border-2 bg-tray p-5 transition-colors duration-300 sm:p-6 ${miss ? "border-wrong" : v ? "border-transparent" : "border-transparent"}`}
                >
                  <fieldset>
                    <legend className="flex items-start gap-3 text-[17px] font-semibold leading-snug">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-bold text-porcelain transition-colors duration-300" style={{ background: v ? ACCENTS[qi] : "#b9a48d" }}>
                        {v ? "✓" : qi + 1}
                      </span>
                      <span className="pt-0.5">{q.text}</span>
                    </legend>
                    {/* scale: a track with a sliding marker */}
                    <div className="relative mt-4 grid grid-cols-5 rounded-[18px] bg-porcelain p-1 ring-1 ring-line">
                      {labels.map((l, i) => {
                        const n = i + 1;
                        const on = v === n;
                        return (
                          <label key={n} className="group relative flex min-h-[64px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[14px] px-1 py-2 text-center">
                            <input type="radio" name={q.id} value={n} checked={on} onChange={() => setAns((a) => ({ ...a, [q.id]: n }))} className="peer sr-only" />
                            {on && <motion.span layoutId={`pick-${q.id}`} className="absolute inset-0 rounded-[14px]" style={{ background: MAROON }} transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                            <span className="absolute inset-0 rounded-[14px] ring-ink peer-focus-visible:ring-2" aria-hidden />
                            <span className={`relative text-[18px] font-bold tabular-nums transition-colors duration-200 ${on ? "text-[#f4e7d3]" : "text-ink group-hover:text-red"}`}>{n}</span>
                            <span className={`relative text-[10.5px] leading-tight transition-colors duration-200 sm:text-[12px] ${on ? "text-[#f4e7d3]/85" : "text-muted"}`}>{l}</span>
                          </label>
                        );
                      })}
                    </div>
                    <AnimatePresence>{miss && <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-2 text-[13.5px] font-semibold text-wrong">Please pick one.</motion.p>}</AnimatePresence>
                  </fieldset>
                </motion.li>
              );
            })}
            <motion.li initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: (reduce ? 0 : 2.1) + 0.4 }} className="rounded-[26px] bg-tray p-5 sm:p-6">
              <label htmlFor="feedback" className="flex items-start gap-3 text-[17px] font-semibold leading-snug">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#b9a48d] text-[13px] font-bold text-porcelain">{SURVEY.length + 1}</span>
                <span className="pt-0.5">
                  Any feedback on the module? <span className="font-normal text-muted">(optional)</span>
                </span>
              </label>
              <textarea
                id="feedback"
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={4}
                maxLength={2000}
                className="mt-3 w-full rounded-2xl border border-line bg-porcelain px-4 py-3 text-[15.5px] leading-relaxed transition-colors focus:border-ink focus:outline-none"
                placeholder="What worked, what was confusing, anything you'd change."
              />
            </motion.li>

            <li className="flex flex-wrap items-center gap-4 pt-2">
              <motion.button
                onClick={submit}
                disabled={busy}
                whileHover={full && !busy ? { y: -2 } : undefined}
                whileTap={{ scale: 0.97 }}
                className={`rounded-full px-7 py-3.5 text-[16px] font-semibold transition-colors duration-300 ${full ? "bg-red text-porcelain shadow-[0_12px_26px_-14px_rgba(181,0,0,.7)]" : "bg-ink text-porcelain"} disabled:opacity-70`}
              >
                {busy ? "Serving…" : "Serve my results"}
              </motion.button>
              <span className="text-[14px] text-muted">{full ? "All six answered." : `${done} of ${SURVEY.length} answered`}</span>
            </li>
          </ol>

          {/* Bo, beside the questions */}
          <aside className="hidden lg:block">
            <div className="sticky top-24 rounded-[26px] bg-cream-2 p-5">
              <div className="mx-auto h-24 w-24">
                <Bowl mood={busy ? "wow" : full ? "happy" : done ? "encourage" : "neutral"} talking={!busy} />
              </div>
              <AnimatePresence mode="wait">
                <motion.p key={bo} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.3 }} className="mt-3 rounded-[18px] rounded-tl-md bg-porcelain px-4 py-3 text-[15px] leading-relaxed">
                  <span className="font-semibold text-red-2">Bo: </span>
                  {bo}
                </motion.p>
              </AnimatePresence>
              <div className="mt-4 flex justify-center gap-1.5" aria-label={`${done} of ${SURVEY.length} answered`}>
                {FOODS.map((f, i) => (
                  <motion.img key={f.img} src={`/food/${f.img}.webp`} alt="" className="illus h-8 w-8 object-contain" animate={{ opacity: filled[i] ? 1 : 0.18, scale: filled[i] ? 1 : 0.85 }} transition={{ type: "spring", stiffness: 300, damping: 18 }} />
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* small screens: Bo and the plate progress stay in reach at the bottom */}
      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-4 lg:hidden">
        <motion.div initial={{ y: 80 }} animate={{ y: intro ? 80 : 0 }} transition={{ type: "spring", stiffness: 200, damping: 22 }} className="pointer-events-auto flex items-center gap-2 rounded-full bg-porcelain/95 px-3 py-1.5 shadow-[0_10px_30px_-12px_rgba(46,27,18,.5)] ring-1 ring-line backdrop-blur">
          <div className="h-8 w-8">
            <Bowl mood={full ? "happy" : "neutral"} />
          </div>
          {FOODS.map((f, i) => (
            <motion.img key={f.img} src={`/food/${f.img}.webp`} alt="" className="illus h-6 w-6 object-contain" animate={{ opacity: filled[i] ? 1 : 0.18, scale: filled[i] ? 1 : 0.8 }} />
          ))}
          <span className="ml-1 text-[13px] font-semibold tabular-nums">{done}/6</span>
        </motion.div>
      </div>
    </>
  );
}
