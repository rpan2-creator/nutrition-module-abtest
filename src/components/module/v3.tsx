"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Options } from "@/components/items/Options";
import { VersionPill } from "@/components/ab/version";
import type { Option } from "@/content/tests";
import type { KC } from "@/content/kcs";
import type { Condition } from "@/lib/session";
import { track } from "@/lib/track";
import { coachSay } from "@/lib/coach";
import { FOODS, type Food } from "@/content/foods";
import { Burst, Practice, type PracticeItem } from "./Practice";

/* ════════════════════════════════════════════════════════════════════════
   The A/B step.

   Both versions answer the same question and then see exactly the same
   feedback (per-option notes + "Why it works" + key points).
   Version B, and only B, writes one sentence explaining the choice BEFORE any
   feedback appears, then ticks which key points that sentence already made.
   Nothing on screen gives the reason away while B is writing, so B has to
   generate it (self-explanation). Correctness is logged only when the feedback
   is shown, so the guide's reaction also comes at the same moment for both.
   ════════════════════════════════════════════════════════════════════════ */

export interface TaskQuestion {
  id: string;
  /** Shown above the options when a task has more than one question. */
  label?: string;
  options: Option[];
  correct: string;
  /** One line per option, shown after answering (identical for A and B). */
  feedback: Record<string, string>;
}

export interface KeyPoint {
  id: string;
  text: string;
}

const MIN_CHARS = 25;

export function ExplainedTask({
  id,
  kc,
  condition,
  scenario,
  prompt,
  questions,
  explainPrompt = "Before you see the answer: why did you choose this? Write one sentence.",
  scaffold,
  why,
  points,
  onDone,
}: {
  id: string;
  kc: KC;
  condition: Condition;
  scenario: React.ReactNode;
  prompt?: string;
  questions: TaskQuestion[];
  explainPrompt?: string;
  /** Structure only — never content that gives the answer away. */
  scaffold: string;
  why: string;
  points: KeyPoint[];
  onDone: () => void;
}) {
  const writes = condition === "B";
  const [values, setValues] = useState<Record<string, string | null>>({});
  const [stage, setStage] = useState<"answer" | "explain" | "feedback" | "done">("answer");
  const [text, setText] = useState("");
  const [had, setHad] = useState<Record<string, boolean>>({});
  const shownAt = useRef(performance.now());
  const stageAt = useRef(performance.now());
  const writeRef = useRef<HTMLTextAreaElement>(null);
  const fbRef = useRef<HTMLDivElement>(null);

  const allPicked = questions.every((q) => values[q.id]);
  const allRight = questions.every((q) => values[q.id] === q.correct);

  // the guide introduces every task the same way, in both versions
  useEffect(() => {
    const t = setTimeout(() => coachSay({ text: "Read the situation first, then make your pick.", mood: "think", target: `[data-coach="task-${id}"]` }), 900);
    return () => clearTimeout(t);
  }, [id]);

  function lockAnswer() {
    const now = performance.now();
    track({ phase: "learn", screen: id, event_type: "click", item_id: id, kc, response: values, duration_ms: now - shownAt.current, meta: { step: "task", action: "answer_locked", version: condition } });
    stageAt.current = now;
    if (writes) {
      setStage("explain");
      setTimeout(() => writeRef.current?.focus({ preventScroll: true }), 250);
    } else reveal();
  }

  function submitExplanation() {
    track({
      phase: "learn",
      screen: id,
      event_type: "answer",
      item_id: `${id}-explain`,
      kc,
      response: text.trim(),
      correct: null,
      duration_ms: performance.now() - stageAt.current,
      meta: { step: "explain", action: "write", version: "B", chars: text.trim().length },
    });
    reveal();
  }

  function reveal() {
    for (const q of questions) {
      track({
        phase: "learn",
        screen: id,
        event_type: "answer",
        item_id: questions.length > 1 ? `${id}-${q.id}` : id,
        kc,
        response: values[q.id],
        correct: values[q.id] === q.correct,
        duration_ms: performance.now() - shownAt.current,
        meta: { step: "task", version: condition, final: true },
      });
    }
    stageAt.current = performance.now();
    setStage("feedback");
    setTimeout(() => {
      fbRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      coachSay({ text: "Here's why. Take a moment with it.", mood: "think", target: `[data-coach="why-${id}"]` });
    }, 450);
  }

  function finish() {
    track({
      phase: "learn",
      screen: id,
      event_type: "click",
      item_id: `${id}-feedback`,
      kc,
      response: writes ? had : undefined,
      duration_ms: performance.now() - stageAt.current,
      meta: writes
        ? { step: "self_check", version: "B", points: points.length, ticked: points.filter((p) => had[p.id]).length }
        : { step: "read_feedback", version: "A" },
    });
    setStage("done");
    coachSay({ text: allRight ? "Nicely reasoned. On to the next one." : "That's how it works. You'll see it again soon.", mood: allRight ? "happy" : "encourage" });
    onDone();
  }

  const answered = stage !== "answer";
  const revealed = stage === "feedback" || stage === "done";

  return (
    <section className="rounded-[28px] bg-tray p-5 shadow-[0_1px_0_rgba(17,0,0,0.04)] sm:p-8" aria-labelledby={`${id}-title`}>
      <div className="flex flex-col-reverse items-start gap-2 sm:flex-row sm:justify-between sm:gap-3">
        <div data-coach={`task-${id}`} className="w-full min-w-0 flex-1">
          {scenario}
        </div>
        <VersionPill v={condition} className="shrink-0" />
      </div>

      {prompt && (
        <h3 id={`${id}-title`} className="mt-6 text-[19px] font-semibold leading-snug">
          {prompt}
        </h3>
      )}

      <div className="mt-4 grid gap-6">
        {questions.map((q) => (
          <div key={q.id}>
            {q.label && <p className="mb-2.5 text-[16px] font-semibold">{q.label}</p>}
            <Options
              name={`${id}-${q.id}`}
              options={q.options}
              value={values[q.id] ?? null}
              onChange={(v) => !answered && setValues((s) => ({ ...s, [q.id]: v as string }))}
              revealed={revealed}
              correct={revealed ? q.correct : undefined}
              locked={answered && !revealed}
            />
            {revealed && values[q.id] && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3 grid gap-1.5 text-[15px] leading-relaxed">
                <p className={values[q.id] === q.correct ? "text-ok" : ""}>
                  <span className="font-semibold">{values[q.id] === q.correct ? "Right. " : "Your pick: "}</span>
                  {q.feedback[values[q.id]!]}
                </p>
                {values[q.id] !== q.correct && (
                  <p className="text-ok">
                    <span className="font-semibold">Best answer: </span>
                    {q.feedback[q.correct]}
                  </p>
                )}
              </motion.div>
            )}
          </div>
        ))}
      </div>

      {stage === "answer" && (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button onClick={lockAnswer} disabled={!allPicked} className="btn-primary">
            {writes ? "Lock in my answer" : "Check my answer"}
          </button>
          {!allPicked && <span className="text-[14px] text-muted">{questions.length > 1 ? "Answer both parts to continue." : "Pick one to continue."}</span>}
        </div>
      )}

      {/* Version B only: write before any feedback */}
      <AnimatePresence>
        {stage === "explain" && (
          <motion.div
            key="write"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="mt-6 rounded-[22px] border border-line bg-porcelain p-5">
              <label htmlFor={`${id}-write`} className="block text-[16.5px] font-semibold leading-snug">
                {explainPrompt}
              </label>
              <p className="mt-1 text-[14px] text-muted">{scaffold}</p>
              <textarea
                id={`${id}-write`}
                ref={writeRef}
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={3}
                placeholder="I chose this because…"
                className="mt-3 w-full resize-none rounded-2xl border border-line bg-tray p-4 text-[16px] leading-relaxed transition-colors focus:border-ink focus:outline-none"
              />
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button onClick={submitExplanation} disabled={text.trim().length < MIN_CHARS} className="btn-primary">
                  See the answer
                </button>
                <CharMeter n={text.trim().length} min={MIN_CHARS} />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Feedback: identical text for both versions */}
      {revealed && (
        <motion.div ref={fbRef} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="mt-6 scroll-mb-28">
          <div data-coach={`why-${id}`} className="rounded-[22px] bg-cream-2 p-5 sm:p-6">
            <p className="flex items-center gap-2 text-[15px] font-semibold text-red-2">
              {allRight && <Burst />}
              Why it works
            </p>
            <p className="mt-2 text-[16.5px] leading-relaxed">{why}</p>

            {writes && text && (
              <div className="mt-4 rounded-2xl border border-line bg-tray p-4">
                <p className="text-[13px] font-semibold text-muted">You wrote</p>
                <p className="mt-1 text-[15.5px] leading-relaxed">&ldquo;{text.trim()}&rdquo;</p>
              </div>
            )}

            <p className="mt-4 text-[14.5px] font-semibold">{writes ? "Which of these key points did your sentence make?" : "Key points"}</p>
            <ul className="mt-2 grid gap-2">
              {points.map((p) =>
                writes ? (
                  <li key={p.id}>
                    <label
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 text-[15px] leading-snug transition-[border-color,background-color] ${
                        had[p.id] ? "border-ok bg-ok-tint" : "border-line bg-tray hover:border-ink/40"
                      } ${stage === "done" ? "cursor-default" : ""}`}
                    >
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={!!had[p.id]}
                        disabled={stage === "done"}
                        onChange={() => setHad((h) => ({ ...h, [p.id]: !h[p.id] }))}
                      />
                      <span className={`mark square mt-0.5 ${had[p.id] ? "on" : ""}`} aria-hidden />
                      <span>{p.text}</span>
                    </label>
                  </li>
                ) : (
                  <li key={p.id} className="flex items-start gap-3 rounded-xl border border-line bg-tray px-3.5 py-2.5 text-[15px] leading-snug">
                    <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-ink" aria-hidden />
                    <span>{p.text}</span>
                  </li>
                ),
              )}
            </ul>
            {writes && stage !== "done" && <p className="mt-2 text-[13.5px] text-muted">Anything you missed is worth adding to your sentence in your head.</p>}
          </div>
          {stage !== "done" && (
            <button onClick={finish} className="btn-primary mt-5">
              {writes ? "Done comparing" : "Continue"}
            </button>
          )}
        </motion.div>
      )}
    </section>
  );
}

function CharMeter({ n, min }: { n: number; min: number }) {
  const pct = Math.min(1, n / min);
  const ok = n >= min;
  return (
    <span className="flex items-center gap-2 text-[13.5px] text-muted" aria-live="polite">
      <svg viewBox="0 0 20 20" className="h-5 w-5 -rotate-90" aria-hidden>
        <circle cx="10" cy="10" r="8" fill="none" stroke="var(--line)" strokeWidth="2.5" />
        <motion.circle
          cx="10"
          cy="10"
          r="8"
          fill="none"
          stroke={ok ? "var(--ok)" : "var(--ink)"}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={2 * Math.PI * 8}
          animate={{ strokeDashoffset: (1 - pct) * 2 * Math.PI * 8 }}
          transition={{ duration: 0.2 }}
        />
      </svg>
      {ok ? "Good — that's a full sentence." : "Write a full sentence to continue."}
    </span>
  );
}

/* ════════════════════════ Scenario pieces ════════════════════════ */

const HAND_IMG = { fist: "/food/hand-fist.webp", palm: "/food/hand-palm.webp", thumb: "/food/hand-thumb.webp", cupped: "/food/hand-cupped.webp" } as const;
type Hand = keyof typeof HAND_IMG;

export function Scenario({ who, children, tags }: { who: string; children: React.ReactNode; tags?: string[] }) {
  return (
    <div>
      <p className="text-[14px] font-semibold text-red-2">{who}</p>
      <div className="mt-1 text-[17px] leading-relaxed">{children}</div>
      {tags && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <span key={t} className="rounded-full bg-cream-2 px-2.5 py-1 text-[12.5px] font-semibold">
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** A meal drawn as its foods, each with an optional hand-measure count. */
export function Meal({ items }: { items: { img: string; label: string; hand?: Hand; n?: number }[] }) {
  return (
    <div className="mt-4 flex flex-wrap gap-2.5">
      {items.map((it, i) => (
        <motion.div
          key={it.label}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 * i }}
          className="flex min-w-[150px] flex-1 items-center gap-3 rounded-2xl bg-cream-2 px-3 py-2.5"
        >
          <img src={it.img} alt="" className="illus h-14 w-14 shrink-0" />
          <div className="min-w-0">
            <p className="text-[14px] font-semibold leading-tight">{it.label}</p>
            {it.hand && it.n ? (
              <p className="mt-1 flex flex-wrap items-center gap-x-0.5" aria-label={`${it.n} ${it.hand}${it.n > 1 ? "s" : ""}`}>
                {Array.from({ length: it.n }, (_, k) => (
                  <img key={k} src={HAND_IMG[it.hand!]} alt="" className="illus h-6 w-6" />
                ))}
                <span className="ml-1 whitespace-nowrap text-[12.5px] text-muted">
                  {it.n} {it.hand}
                  {it.n > 1 ? "s" : ""}
                </span>
              </p>
            ) : null}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

/** Two days side by side on one 8 am – 9 pm line. */
export function TwoDays() {
  const start = 8,
    end = 21;
  const x = (h: number) => `${((h - start) / (end - start)) * 100}%`;
  const days = [
    { name: "Monday", lunch: 11.5, lunchLabel: "Lunch 11:30" },
    { name: "Wednesday", lunch: 14.5, lunchLabel: "Big lunch 2:30" },
  ];
  return (
    <div className="mt-4 grid gap-3">
      {days.map((d, i) => (
        <motion.div key={d.name} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 * i }} className="rounded-2xl bg-cream-2 px-4 pb-3 pt-3">
          <p className="text-[13.5px] font-semibold">{d.name}</p>
          <div className="relative mt-7 h-2 rounded-full bg-line">
            {/* gap since lunch until 3:30 */}
            <motion.div
              className="absolute top-0 h-2 rounded-full"
              style={{ left: x(d.lunch), background: "color-mix(in srgb, var(--carb) 35%, transparent)" }}
              initial={{ width: 0 }}
              animate={{ width: `calc(${x(15.5)} - ${x(d.lunch)})` }}
              transition={{ delay: 0.3 + 0.15 * i, duration: 0.6 }}
            />
            <Marker at={x(d.lunch)} label={d.lunchLabel} tone="ink" below />
            <Marker at={x(15.5)} label="3:30 ?" tone="red" />
            <div className="absolute -top-1 h-4 rounded-md bg-ink/80" style={{ left: x(17), width: `calc(${x(19)} - ${x(17)})` }} />
            <span className="absolute -top-[22px] text-[11.5px] font-semibold" style={{ left: x(17.2) }}>
              Practice 5–7
            </span>
          </div>
          <div className="mt-7 flex justify-between text-[11px] text-muted">
            <span>8 am</span>
            <span>12</span>
            <span>4 pm</span>
            <span>9 pm</span>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function Marker({ at, label, tone, below = false }: { at: string; label: string; tone: "ink" | "red"; below?: boolean }) {
  const dot = <span className={`mx-auto block h-3.5 w-3.5 rounded-full border-2 border-cream-2 ${tone === "red" ? "bg-red" : "bg-ink"}`} />;
  const text = <span className={`block text-[11.5px] font-semibold ${tone === "red" ? "text-red" : ""}`}>{label}</span>;
  return (
    <span className={`absolute -translate-x-1/2 whitespace-nowrap text-center ${below ? "-top-[3px]" : "-top-[22px]"}`} style={{ left: at }}>
      {below ? (
        <>
          {dot}
          {text}
        </>
      ) : (
        <>
          {text}
          <span className="mt-0.5 block">{dot}</span>
        </>
      )}
    </span>
  );
}

/** Protein per meal across a day. */
export function DayProtein({ meals }: { meals: { time: string; what: string; g: number }[] }) {
  const max = Math.max(...meals.map((m) => m.g), 1);
  return (
    <div className="mt-4 grid gap-2">
      {meals.map((m, i) => (
        <div key={m.time} className="grid grid-cols-[64px_minmax(0,1fr)_minmax(90px,40%)] items-center gap-3 rounded-2xl bg-cream-2 px-3 py-2.5">
          <span className="text-[13px] font-semibold tabular-nums">{m.time}</span>
          <span className="text-[14px] leading-snug">{m.what}</span>
          <span className="flex items-center gap-2">
            <span className="h-3 flex-1 overflow-hidden rounded-full bg-tray">
              <motion.span
                className="block h-full rounded-full bg-protein"
                initial={{ width: 0 }}
                animate={{ width: `${(m.g / max) * 100}%` }}
                transition={{ delay: 0.2 + i * 0.12, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
              />
            </span>
            <span className="w-10 text-right text-[12.5px] tabular-nums text-muted">{m.g} g</span>
          </span>
        </div>
      ))}
      <p className="text-[12.5px] text-muted">Bars show protein in each meal.</p>
    </div>
  );
}

/* ════════════════════════ Part 1 · sort by protein in one portion ════════════════════════ */

const SORT_FOODS: { f: Food; bin: 0 | 1 | 2; line: string }[] = [
  { f: FOODS.greek, bin: 0, line: "About 17 g in a cup — strained, so the protein is concentrated." },
  { f: FOODS.granola, bin: 2, line: "About 4 g. Looks sporty, but it's mostly carbohydrate." },
  { f: FOODS.beans, bin: 1, line: "About 8 g in ½ cup, plus carbohydrate and fiber." },
  { f: FOODS.almondmilk, bin: 2, line: "About 1 g a cup — mostly water." },
  { f: FOODS.chicken, bin: 0, line: "About 26 g in a palm-sized piece." },
  { f: FOODS.pb, bin: 1, line: "About 7 g, but 16 g of fat — more a fat source than a protein source." },
  { f: FOODS.milk, bin: 1, line: "About 8 g a cup — eight times almond milk." },
  { f: FOODS.regular, bin: 1, line: "About 9 g in a cup — half of Greek yogurt." },
];
const SORT_BINS = ["Real source · 10 g+", "Some · 5–9 g", "Little · under 5 g"];

export function ProteinSort({ onDone }: { onDone: () => void }) {
  const [placed, setPlaced] = useState<Record<string, 0 | 1 | 2>>({});
  const [checked, setChecked] = useState(false);
  const shownAt = useRef(performance.now());
  const all = SORT_FOODS.every((x) => placed[x.f.id] !== undefined);
  const score = SORT_FOODS.filter((x) => placed[x.f.id] === x.bin).length;

  function check() {
    for (const x of SORT_FOODS) {
      track({ phase: "learn", screen: "p1-sort", event_type: "answer", item_id: `p1-sort-${x.f.id}`, kc: "real_source", response: SORT_BINS[placed[x.f.id]], correct: placed[x.f.id] === x.bin, duration_ms: performance.now() - shownAt.current });
    }
    setChecked(true);
    onDone();
  }

  return (
    <div className="rounded-[28px] bg-tray p-5 sm:p-8">
      <p className="text-[17px] leading-relaxed">
        For one usual portion of each food, how much protein do you think it brings? Place each one, then check.
      </p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {SORT_FOODS.map((x, i) => {
          const p = placed[x.f.id];
          const right = checked && p === x.bin;
          const wrong = checked && p !== x.bin;
          return (
            <motion.div
              key={x.f.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.04 * i }}
              className={`rounded-[20px] border bg-porcelain p-3.5 transition-colors ${right ? "border-ok" : wrong ? "border-wrong shake" : "border-line"}`}
            >
              <div className="flex items-center gap-3">
                <img src={x.f.img} alt="" className="illus h-12 w-12 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold leading-tight">{x.f.name}</p>
                  <p className="text-[12.5px] text-muted">{x.f.portion}</p>
                </div>
                {checked && (
                  <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={`font-display text-[22px] font-extrabold tabular-nums ${right ? "text-ok" : "text-ink"}`}>
                    {x.f.protein} g
                  </motion.span>
                )}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label={`Protein in ${x.f.name}`}>
                {SORT_BINS.map((b, k) => {
                  const on = p === k;
                  const isAns = checked && x.bin === k;
                  return (
                    <button
                      key={b}
                      role="radio"
                      aria-checked={on}
                      disabled={checked}
                      onClick={() => setPlaced((s) => ({ ...s, [x.f.id]: k as 0 | 1 | 2 }))}
                      className={`rounded-full px-1.5 py-1.5 text-[11.5px] font-semibold leading-tight transition-[background-color,color,transform] active:scale-95 ${
                        on ? (checked ? (right ? "bg-ok text-white" : "bg-wrong text-white") : "bg-ink text-white") : isAns ? "bg-ok-tint text-ok ring-1 ring-ok" : "bg-cream-2 text-ink hover:bg-line"
                      } disabled:cursor-default`}
                    >
                      {b.split(" · ")[0]}
                      <span className="block font-medium opacity-75">{b.split(" · ")[1]}</span>
                    </button>
                  );
                })}
              </div>
              {checked && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-2 text-[13px] leading-snug text-muted">
                  {x.line}
                </motion.p>
              )}
            </motion.div>
          );
        })}
      </div>
      {!checked ? (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button onClick={check} disabled={!all} className="btn-primary">
            Check my sorting
          </button>
          <span className="text-[14px] text-muted">{Object.keys(placed).length} of {SORT_FOODS.length} placed</span>
        </div>
      ) : (
        <p className="rise mt-6 rounded-2xl bg-cream-2 p-4 text-[15px] leading-relaxed">
          <strong>
            {score} of {SORT_FOODS.length} right.
          </strong>{" "}
          The foods that surprise most people are the granola bar, almond milk and peanut butter: they sit near protein foods, but one portion brings little protein.
        </p>
      )}
    </div>
  );
}

/* ════════════════════════ Part 2 · faded worked example: size a bowl ════════════════════════ */

export function FadedBowl({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(2); // step 1 is worked for the learner; 2 is half-worked; 3 is their own
  const [pick2, setPick2] = useState<string | null>(null);
  const [pick3, setPick3] = useState<string | null>(null);
  const [tries, setTries] = useState<Record<number, number>>({});
  const shownAt = useRef(performance.now());

  function answer(n: 2 | 3, id: string, right: boolean) {
    const t = (tries[n] ?? 0) + 1;
    setTries((s) => ({ ...s, [n]: t }));
    track({ phase: "learn", screen: "p2-bowl", event_type: "answer", item_id: `p2-bowl-${n}`, kc: n === 2 ? "portion_adjust" : "hidden_energy", response: id, correct: right, attempt: t, duration_ms: performance.now() - shownAt.current });
    if (n === 2) setPick2(id);
    else setPick3(id);
    if (right || t >= 2) {
      if (n === 2) setTimeout(() => setStep(3), 900);
      else setTimeout(onDone, 300);
    }
  }

  const s2 = [
    { id: "1", t: "1 palm" },
    { id: "2", t: "2 palms" },
    { id: "3", t: "3 palms" },
  ];
  const s3 = [
    { id: "veg", t: "The vegetables" },
    { id: "sauce", t: "The glossy sauce" },
    { id: "rice", t: "The rice" },
  ];

  return (
    <div className="rounded-[28px] bg-tray p-5 sm:p-8">
      <Scenario who="A dining-hall stir-fry bowl" tags={["Rice", "Chicken", "Vegetables", "Glossy sauce"]}>
        Size this bowl the way a dietitian would, one part at a time. The first part is done for you.
      </Scenario>

      <ol className="mt-6 grid gap-3">
        {/* step 1 — fully worked */}
        <FadeStep n={1} title="Rice" state="worked">
          <div className="flex flex-wrap items-center gap-3">
            <img src="/food/rice.webp" alt="" className="illus h-16 w-16" />
            <span className="text-[15px] leading-snug">
              The rice is a mound about the size of <strong>two fists</strong>.
            </span>
            <span className="flex">
              <img src={HAND_IMG.fist} alt="" className="illus h-9 w-9" />
              <img src={HAND_IMG.fist} alt="" className="illus h-9 w-9" />
            </span>
          </div>
        </FadeStep>

        {/* step 2 — half worked: hint given, learner answers */}
        <FadeStep n={2} title="Chicken" state={step >= 2 ? (pick2 === "2" ? "done" : "open") : "locked"}>
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex">
              <img src="/food/chicken.webp" alt="" className="illus h-16 w-16" />
              <img src="/food/chicken.webp" alt="" className="illus -ml-4 h-16 w-16" />
            </span>
            <span className="flex-1 text-[15px] leading-snug">
              Two pieces, each about as wide and thick as the flat of your hand. <span className="text-muted">Hint: one palm-sized piece = 1 palm.</span>
            </span>
          </div>
          <ChoiceRow items={s2} value={pick2} right="2" disabled={step !== 2 || pick2 === "2" || (tries[2] ?? 0) >= 2} onPick={(id) => answer(2, id, id === "2")} />
          {pick2 && pick2 !== "2" && (tries[2] ?? 0) < 2 && <p className="rise mt-2 text-[14px] text-wrong">Count the pieces: each one is about one palm.</p>}
          {pick2 && (pick2 === "2" || (tries[2] ?? 0) >= 2) && <p className="rise mt-2 text-[14px] text-ok">Two pieces, one palm each: about 2 palms.</p>}
        </FadeStep>

        {/* step 3 — learner does it alone */}
        <FadeStep n={3} title="What's easy to miss?" state={step >= 3 ? (pick3 === "sauce" ? "done" : "open") : "locked"}>
          <p className="text-[15px] leading-snug">Which part of this bowl is most likely to add energy you don&rsquo;t notice?</p>
          <ChoiceRow items={s3} value={pick3} right="sauce" disabled={step !== 3 || pick3 === "sauce" || (tries[3] ?? 0) >= 2} onPick={(id) => answer(3, id, id === "sauce")} />
          {pick3 && pick3 !== "sauce" && (tries[3] ?? 0) < 2 && (
            <p className="rise mt-2 text-[14px] text-wrong">{pick3 === "rice" ? "You already sized the rice. Look for what you can't measure by eye." : "Vegetables add volume with little energy."}</p>
          )}
          {pick3 && (pick3 === "sauce" || (tries[3] ?? 0) >= 2) && (
            <p className="rise mt-2 text-[14px] text-ok">The glossy sauce: stir-fry sauces are often oil-based, and two thumbs (about 2 tablespoons) of oil is about 240 kcal.</p>
          )}
        </FadeStep>
      </ol>
    </div>
  );
}

function FadeStep({ n, title, state, children }: { n: number; title: string; state: "worked" | "open" | "done" | "locked"; children: React.ReactNode }) {
  return (
    <motion.li
      layout
      className={`rounded-[20px] border p-4 transition-colors ${state === "locked" ? "border-dashed border-line opacity-50" : state === "open" ? "border-ink bg-porcelain" : "border-line bg-porcelain"}`}
    >
      <p className="mb-2.5 flex items-center gap-2 text-[14px] font-semibold">
        <span className={`grid h-6 w-6 place-items-center rounded-full text-[12px] ${state === "worked" || state === "done" ? "tick bg-ok text-white" : "bg-ink text-porcelain"}`}>
          {state === "worked" || state === "done" ? "✓" : n}
        </span>
        {title}
        <span className="text-[12.5px] font-medium text-muted">{state === "worked" ? "· worked for you" : state === "locked" ? "· next" : state === "open" ? "· your turn" : ""}</span>
      </p>
      {state !== "locked" && children}
    </motion.li>
  );
}

function ChoiceRow({ items, value, right, disabled, onPick }: { items: { id: string; t: string }[]; value: string | null; right: string; disabled: boolean; onPick: (id: string) => void }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {items.map((it) => {
        const on = value === it.id;
        return (
          <button
            key={it.id}
            disabled={disabled}
            onClick={() => onPick(it.id)}
            className={`rounded-full border px-4 py-2 text-[14.5px] font-semibold transition-[background-color,border-color,transform] active:scale-95 ${
              on ? (it.id === right ? "pop border-ok bg-ok text-white" : "shake border-wrong bg-wrong-tint text-wrong") : "border-line bg-tray hover:border-ink"
            } disabled:cursor-default`}
          >
            {it.t}
          </button>
        );
      })}
    </div>
  );
}

/* ════════════════════════ Part 3 · keep or change ════════════════════════ */

const HABITS: { id: string; text: string; keep: boolean; line: string }[] = [
  { id: "lunch", text: "A full lunch around 1 pm", keep: true, line: "Keep. A full lunch is good fuel; it's what comes after that needs work." },
  { id: "chips", text: "A bag of chips at 4 pm", keep: false, line: "Change. Chips are mostly carbohydrate and fat; a snack with some protein lasts better." },
  { id: "drink", text: "An energy drink at 5:30, right before practice", keep: false, line: "Change. Caffeine and sugar aren't fuel that lasts two hours; a light snack an hour before helps more." },
  { id: "water", text: "A water bottle during practice", keep: true, line: "Keep. Drinking water during practice is a good habit." },
  { id: "dinner", text: "Dinner with protein after practice", keep: true, line: "Keep. A meal with protein after training helps recovery." },
];

export function KeepOrChange({ onDone }: { onDone: () => void }) {
  const [pick, setPick] = useState<Record<string, boolean>>({});
  const [checked, setChecked] = useState(false);
  const shownAt = useRef(performance.now());
  const all = HABITS.every((h) => pick[h.id] !== undefined);

  function check() {
    for (const h of HABITS)
      track({ phase: "learn", screen: "p3-keep", event_type: "answer", item_id: `p3-keep-${h.id}`, kc: "current_vs_target", response: pick[h.id] ? "keep" : "change", correct: pick[h.id] === h.keep, duration_ms: performance.now() - shownAt.current });
    setChecked(true);
    onDone();
  }

  return (
    <div className="rounded-[28px] bg-tray p-5 sm:p-8">
      <Scenario who="Jordan, second-year student" tags={["Practice 6 pm, three days a week", "Goal: more energy at practice"]}>
        &ldquo;Here&rsquo;s my usual day. I feel flat at practice.&rdquo; What Jordan does now isn&rsquo;t automatically what Jordan should keep. For each habit, keep it or change it?
      </Scenario>
      <ul className="mt-5 grid gap-2.5">
        {HABITS.map((h) => {
          const v = pick[h.id];
          const right = checked && v === h.keep;
          return (
            <li key={h.id} className={`rounded-[18px] border bg-porcelain p-3.5 transition-colors ${checked ? (right ? "border-ok" : "border-wrong") : "border-line"}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-[15.5px] font-medium">{h.text}</span>
                <span className="flex gap-1.5" role="radiogroup" aria-label={h.text}>
                  {[
                    { k: true, t: "Keep" },
                    { k: false, t: "Change" },
                  ].map((o) => (
                    <button
                      key={o.t}
                      role="radio"
                      aria-checked={v === o.k}
                      disabled={checked}
                      onClick={() => setPick((s) => ({ ...s, [h.id]: o.k }))}
                      className={`min-w-[76px] rounded-full px-3 py-1.5 text-[13.5px] font-semibold transition-[background-color,transform] active:scale-95 ${
                        v === o.k ? (checked ? (right ? "bg-ok text-white" : "bg-wrong text-white") : "bg-ink text-white") : "bg-cream-2 hover:bg-line"
                      } disabled:cursor-default`}
                    >
                      {o.t}
                    </button>
                  ))}
                </span>
              </div>
              {checked && (
                <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-2 text-[13.5px] leading-snug text-muted">
                  {h.line}
                </motion.p>
              )}
            </li>
          );
        })}
      </ul>
      {!checked && (
        <button onClick={check} disabled={!all} className="btn-primary mt-6">
          Check
        </button>
      )}
    </div>
  );
}

/* ════════════════════════ Part 4 · faded four questions ════════════════════════ */

export function FadedFour({ onDone }: { onDone?: () => void }) {
  const q3 = [
    { id: "class", t: "Four hours of class, nowhere to eat" },
    { id: "sleep", t: "Going to sleep soon" },
    { id: "race", t: "A race in 30 minutes" },
  ];
  const q4 = [
    { id: "add", t: "Swap some fries for a grilled-chicken wrap; water instead of soda" },
    { id: "skip", t: "Skip lunch and wait for dinner" },
    { id: "soda", t: "Add a second soda for energy" },
  ];
  const [a3, setA3] = useState<string | null>(null);
  const [a4, setA4] = useState<string | null>(null);
  const done = a3 === "class" && a4 === "add";
  const told = useRef(false);
  useEffect(() => {
    if (done && !told.current) {
      told.current = true;
      onDone?.();
    }
  }, [done, onDone]);

  function pick(n: 3 | 4, id: string, right: boolean) {
    track({ phase: "learn", screen: "p4-faded", event_type: "answer", item_id: `p4-faded-q${n}`, kc: "context_tradeoff", response: id, correct: right });
    (n === 3 ? setA3 : setA4)(id);
  }

  const rows = [
    { q: "What's there?", a: "Mostly carbohydrate and fat; no protein, almost no fiber.", given: true },
    { q: "How much?", a: "A medium order of fries plus a 20 oz soda.", given: true },
  ];
  return (
    <div className="w-full">
      <p className="mb-3 rounded-2xl bg-cream-2 px-4 py-3 text-[15px] leading-snug">
        <strong>2 pm:</strong> fries and a soda, then class until 6.
      </p>
      <ol className="grid gap-2">
        {rows.map((r, i) => (
          <li key={r.q} className="grid grid-cols-[26px_1fr] gap-x-3 rounded-2xl bg-tray px-3.5 py-3">
            <span className="mt-0.5 grid h-6 w-6 place-items-center rounded-full bg-ok text-[12px] font-semibold text-white">{i + 1}</span>
            <div>
              <p className="text-[14.5px] font-semibold">{r.q}</p>
              <p className="text-[14.5px] text-muted">{r.a}</p>
            </div>
          </li>
        ))}
        {[
          { n: 3 as const, q: "What's the situation?", items: q3, right: "class", v: a3 },
          { n: 4 as const, q: "What's one reasonable change?", items: q4, right: "add", v: a4 },
        ].map((r) => (
          <li key={r.q} className={`grid grid-cols-[26px_1fr] gap-x-3 rounded-2xl border px-3.5 py-3 ${r.v === r.right ? "border-ok bg-tray" : "border-ink bg-tray"}`}>
            <span className={`mt-0.5 grid h-6 w-6 place-items-center rounded-full text-[12px] font-semibold ${r.v === r.right ? "tick bg-ok text-white" : "bg-ink text-porcelain"}`}>{r.v === r.right ? "✓" : r.n}</span>
            <div>
              <p className="text-[14.5px] font-semibold">
                {r.q} <span className="font-medium text-muted">· your turn</span>
              </p>
              <div className="mt-2 grid gap-1.5">
                {r.items.map((it) => {
                  const on = r.v === it.id;
                  return (
                    <button
                      key={it.id}
                      disabled={r.v === r.right}
                      onClick={() => pick(r.n, it.id, it.id === r.right)}
                      className={`rounded-xl border px-3 py-2 text-left text-[14px] leading-snug transition-[border-color,background-color,transform] active:scale-[0.99] ${
                        on ? (it.id === r.right ? "pop border-ok bg-ok-tint" : "shake border-wrong bg-wrong-tint") : "border-line hover:border-ink"
                      } disabled:cursor-default`}
                    >
                      {it.t}
                    </button>
                  );
                })}
              </div>
              {r.v && r.v !== r.right && (
                <p className="rise mt-1.5 text-[13.5px] text-wrong">
                  {r.n === 3 ? "Look at what comes after lunch." : "That makes the long afternoon harder. What's missing from this lunch?"}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ════════════════════════ Part 2 · slide visuals ════════════════════════ */

export function HiddenPlates() {
  return (
    <div className="grid w-full gap-3">
      <div className="grid grid-cols-2 gap-3">
        {[
          { t: "Plate A", sub: "Steamed", oil: false },
          { t: "Plate B", sub: "Stir-fried in 2 tbsp oil", oil: true },
        ].map((p) => (
          <div key={p.t} className="rounded-[22px] bg-cream-2 px-2 pb-3 pt-2 text-center">
            <div className="relative mx-auto h-[104px] w-full max-w-[180px]">
              <img src="/food/plate.webp" alt="" className="illus absolute inset-x-0 bottom-0 w-full" />
              <img src="/food/rice.webp" alt="" className="illus absolute left-[12%] top-[14%] h-[52%]" />
              <img src="/food/chicken.webp" alt="" className="illus absolute right-[10%] top-[10%] h-[54%]" />
              <img src="/food/broccoli.webp" alt="" className="illus absolute left-1/2 top-[36%] h-[42%] -translate-x-1/2" />
              {p.oil && <img src="/food/olive-oil.webp" alt="" className="illus absolute -right-1 bottom-0 h-[46%] rotate-[25deg]" />}
            </div>
            <p className="mt-1 text-[14px] font-semibold">{p.t}</p>
            <p className="text-[12.5px] text-muted">{p.sub}</p>
          </div>
        ))}
      </div>
      <div className="rounded-[22px] bg-cream-2 p-4">
        <p className="text-[12.5px] font-semibold text-muted">Energy, relative to plate A</p>
        {[
          { t: "A", w: 62.5 },
          { t: "B", w: 100 },
        ].map((r, i) => (
          <div key={r.t} className="mt-2 grid grid-cols-[20px_1fr] items-center gap-2">
            <span className="text-[13px] font-semibold">{r.t}</span>
            <span className="h-4 overflow-hidden rounded-full bg-tray">
              <motion.span className="flex h-full" initial={{ width: 0 }} whileInView={{ width: `${r.w}%` }} viewport={{ once: true }} transition={{ delay: 0.2 + i * 0.35, duration: 0.7 }}>
                <span className="h-full flex-[400] bg-carb" />
                {i === 1 && <span className="h-full flex-[240] border-l-2 border-tray bg-fat" />}
              </motion.span>
            </span>
          </div>
        ))}
        <p className="mt-2 text-[13px] leading-snug">The oil (darker part) adds about 60% more energy, and you can barely see it.</p>
      </div>
    </div>
  );
}

export function FixLadder() {
  const steps = [
    { t: "Add what's missing", d: "a protein, a vegetable, a carbohydrate" },
    { t: "Swap within a role", d: "white bread → whole-wheat; soda → water" },
    { t: "Adjust an amount", d: "less sauce, a smaller scoop" },
    { t: "Remove a food", d: "last, and only if it doesn't take away a role you need" },
  ];
  return (
    <ol className="grid w-full gap-2">
      {steps.map((s, i) => (
        <motion.li
          key={s.t}
          initial={{ opacity: 0, x: 12 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 * i }}
          className={`grid grid-cols-[30px_1fr] items-start gap-3 rounded-2xl px-4 py-3 ${i === 3 ? "border border-dashed border-line" : "bg-cream-2"}`}
        >
          <span className={`grid h-7 w-7 place-items-center rounded-full text-[13px] font-bold ${i === 3 ? "bg-line text-muted" : "bg-ink text-porcelain"}`}>{i + 1}</span>
          <span>
            <span className="block text-[15px] font-semibold">{s.t}</span>
            <span className="block text-[13.5px] text-muted">{s.d}</span>
          </span>
        </motion.li>
      ))}
    </ol>
  );
}

export function DayCheck() {
  const qs = ["Where is each role missing across the day?", "Where is there already plenty?", "Does fixing one meal take something away from another?"];
  return (
    <div className="grid w-full gap-2">
      {qs.map((q, i) => (
        <motion.div
          key={q}
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.12 * i }}
          className="flex items-center gap-3 rounded-2xl bg-cream-2 px-4 py-3.5 text-[15.5px] font-medium"
        >
          <span className="text-red" aria-hidden>
            ?
          </span>
          {q}
        </motion.div>
      ))}
    </div>
  );
}

/* ════════════════════════ Part 4 · mixed practice ════════════════════════ */

export function PracticeChain({ items, onDone }: { items: PracticeItem[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [ready, setReady] = useState(false);
  const last = i === items.length - 1;
  return (
    <div>
      <div className="mb-3 flex items-center gap-2" aria-label={`Case ${i + 1} of ${items.length}`}>
        {items.map((_, k) => (
          <span key={k} className={`h-1.5 rounded-full transition-all duration-300 ${k === i ? "w-8 bg-red" : k < i ? "w-4 bg-ink/60" : "w-4 bg-line"}`} />
        ))}
        <span className="ml-1 text-[13px] text-muted">
          Case {i + 1} of {items.length}
        </span>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={i} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>
          <Practice
            item={items[i]}
            onDone={() => {
              if (last) onDone();
              else setReady(true);
            }}
          />
        </motion.div>
      </AnimatePresence>
      {ready && !last && (
        <button
          onClick={() => {
            setReady(false);
            setI(i + 1);
          }}
          className="btn-primary rise mt-4"
        >
          Next case
        </button>
      )}
    </div>
  );
}

