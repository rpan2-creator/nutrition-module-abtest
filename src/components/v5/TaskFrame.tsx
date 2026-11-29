"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Condition } from "@/lib/session";
import type { KC } from "@/content/kcs";
import { track } from "@/lib/track";
import { coachSay } from "@/lib/coach";
import { VersionPill } from "@/components/ab/version";

/*
  The one place the two study versions differ, used by EVERY task in the module.

  Both versions: do the task (drag, build, plan…) → lock it in → see the same
  per-choice feedback, the same "Why it works" and the same key points.
  Version B only: after locking in and BEFORE any feedback, write one sentence
  explaining the choice (self-explanation), then tick which key points that
  sentence already made. Nothing on screen gives the reason away while B writes.
  Correctness is logged when feedback appears (meta.final), so Bo reacts at the
  same moment in both versions.
*/

export type Phase = "answer" | "explain" | "reveal" | "done";
export interface Verdict {
  correct: boolean;
  /** One headline, e.g. "3 of 4 plates fixed". */
  headline?: string;
  /** Feedback on the learner's own choices (identical for A and B). */
  lines: { tone: "ok" | "wrong" | "info"; text: string }[];
}
export interface TaskApi<T> {
  phase: Phase;
  answer: T | null;
  /** Report the current answer; `ready` enables "Lock in". */
  set: (a: T | null, ready: boolean) => void;
  /** True once feedback is showing (interactives draw their ✓ / ✗ marks then). */
  revealed: boolean;
  locked: boolean;
}

const MIN_CHARS = 25;

export function TaskFrame<T>({
  id,
  kc,
  condition,
  who,
  portrait,
  scenario,
  prompt,
  children,
  grade,
  explainPrompt = "Before you see how it went: why did you choose this? Write one sentence.",
  scaffold,
  why,
  points,
  onDone,
  lockLabel,
}: {
  id: string;
  kc: KC;
  condition: Condition;
  who?: string;
  portrait?: string;
  scenario?: React.ReactNode;
  prompt: string;
  children: (api: TaskApi<T>) => React.ReactNode;
  grade: (a: T) => Verdict;
  explainPrompt?: string;
  scaffold: string;
  why: React.ReactNode;
  points: { id: string; text: string }[];
  onDone: () => void;
  lockLabel?: string;
}) {
  const writes = condition === "B";
  const [answer, setAnswer] = useState<T | null>(null);
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<Phase>("answer");
  const [text, setText] = useState("");
  const [had, setHad] = useState<Record<string, boolean>>({});
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [attempt, setAttempt] = useState(1);
  const [wrote, setWrote] = useState(false);
  const [gaveUp, setGaveUp] = useState(false);
  const shownAt = useRef(performance.now());
  const stageAt = useRef(performance.now());
  const writeRef = useRef<HTMLTextAreaElement>(null);
  const fbRef = useRef<HTMLDivElement>(null);
  const edits = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => coachSay({ text: "Your turn. Try it, then lock it in.", mood: "think", target: `[data-coach="task-${id}"]` }), 900);
    return () => clearTimeout(t);
  }, [id]);

  const api: TaskApi<T> = {
    phase,
    answer,
    revealed: phase === "reveal" || phase === "done",
    locked: phase !== "answer",
    set: (a, r) => {
      if (phase !== "answer") return;
      edits.current++;
      setAnswer(a);
      setReady(r);
    },
  };

  function lock() {
    const now = performance.now();
    track({ phase: "learn", screen: id, event_type: "click", item_id: id, kc, response: answer, attempt, duration_ms: now - shownAt.current, meta: { step: "task", action: "answer_locked", version: condition, edits: edits.current } });
    stageAt.current = now;
    if (writes && !wrote) {
      setPhase("explain");
      setTimeout(() => {
        writeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        writeRef.current?.focus({ preventScroll: true });
      }, 300);
    } else reveal();
  }

  function submitExplanation() {
    track({ phase: "learn", screen: id, event_type: "answer", item_id: `${id}-explain`, kc, response: text.trim(), correct: null, duration_ms: performance.now() - stageAt.current, meta: { step: "explain", version: "B", chars: text.trim().length } });
    setWrote(true);
    reveal();
  }

  function reveal() {
    const v = grade(answer as T);
    setVerdict(v);
    track({ phase: "learn", screen: id, event_type: "answer", item_id: id, kc, response: answer, correct: v.correct, attempt, duration_ms: performance.now() - shownAt.current, meta: { step: "task", version: condition, final: true } });
    stageAt.current = performance.now();
    setPhase("reveal");
    setTimeout(() => {
      fbRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      coachSay(
        v.correct
          ? { text: attempt > 1 ? "There it is! Here's why that works." : "Yes! Here's why that works.", mood: "happy", target: `[data-coach="why-${id}"]` }
          : { text: attempt >= 2 ? "Close. Read the red lines — they point at what to change." : "Not yet. Look at what went wrong, then try again.", mood: "encourage", target: `[data-coach="fb-${id}"]` },
      );
    }, 600);
  }

  function retry() {
    track({ phase: "learn", screen: id, event_type: "click", item_id: `${id}-retry`, kc, attempt, meta: { step: "retry", version: condition } });
    setAttempt((a) => a + 1);
    setPhase("answer");
    setTimeout(() => document.querySelector(`[data-coach="task-${id}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
  }

  function giveUp() {
    track({ phase: "learn", screen: id, event_type: "click", item_id: `${id}-show-answer`, kc, attempt, meta: { step: "show_answer", version: condition } });
    setGaveUp(true);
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
      attempt,
      meta: writes ? { step: "self_check", version: "B", points: points.length, ticked: points.filter((p) => had[p.id]).length, gave_up: gaveUp } : { step: "read_feedback", version: "A", gave_up: gaveUp },
    });
    setPhase("done");
    onDone();
  }

  return (
    <section className="relative overflow-hidden rounded-[30px] bg-tray shadow-[0_1px_0_rgba(17,0,0,0.04)]" aria-labelledby={`${id}-title`}>
      {/* header strip: who, situation */}
      <div data-coach={`task-${id}`} className="relative border-b border-line bg-cream-2/70 px-5 pb-5 pt-5 sm:px-8 sm:pt-6">
        <div className="flex items-start gap-4">
          {portrait && (
            <motion.img
              src={portrait}
              alt=""
              className="illus h-20 w-20 shrink-0 rounded-full bg-tray object-cover object-top ring-4 ring-tray sm:h-24 sm:w-24"
              initial={{ scale: 0.6, rotate: -8, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 16 }}
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {who && <p className="text-[14px] font-semibold text-red-2">{who}</p>}
              <VersionPill v={condition} className="shrink-0" />
            </div>
            {scenario && <div className="mt-1.5 text-[16px] leading-relaxed">{scenario}</div>}
          </div>
        </div>
        <h3 id={`${id}-title`} className="font-display mt-4 text-[clamp(20px,2.3vw,26px)] font-bold leading-tight">
          {prompt}
        </h3>
      </div>

      <div className="px-5 pb-6 pt-5 sm:px-8 sm:pb-8">
        {children(api)}

        {phase === "answer" && (
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {attempt > 1 && <span className="rounded-full bg-wrong-tint px-3 py-1.5 text-[13px] font-semibold text-red-2">Try {attempt}: change your answer</span>}
            <button onClick={lock} disabled={!ready} className="btn-primary">
              {lockLabel ?? "Lock in my answer"}
            </button>
            {!ready && <span className="text-[14px] text-muted">Finish the task to lock it in.</span>}
          </div>
        )}

        {/* Version B only: write before any feedback */}
        <AnimatePresence>
          {phase === "explain" && (
            <motion.div key="write" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3 }} className="overflow-hidden">
              <div className="mt-6 rounded-[22px] border-2 border-red/25 bg-porcelain p-5">
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-red text-[13px] font-bold text-white" aria-hidden>
                    ✎
                  </span>
                  <label htmlFor={`${id}-write`} className="text-[16.5px] font-semibold leading-snug">
                    {explainPrompt}
                  </label>
                </div>
                <p className="mt-1.5 text-[14px] text-muted">{scaffold}</p>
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
                    See how it went
                  </button>
                  <CharMeter n={text.trim().length} min={MIN_CHARS} />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Feedback: identical for both versions */}
        {(phase === "reveal" || phase === "done") && verdict && (
          <motion.div ref={fbRef} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.25 }} className="mt-6 scroll-mb-28">
            <div className={`flex items-center gap-3 rounded-[20px] px-4 py-3 ${verdict.correct ? "bg-ok-tint" : "bg-wrong-tint"}`}>
              <motion.span
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-[18px] font-bold text-white ${verdict.correct ? "bg-ok" : "bg-wrong"}`}
                initial={{ scale: 0, rotate: -90 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.3 }}
              >
                {verdict.correct ? "✓" : "!"}
              </motion.span>
              <p className="flex-1 text-[16.5px] font-semibold">{verdict.headline ?? (verdict.correct ? "That works." : "Not quite yet.")}</p>
              {attempt > 1 && <span className="rounded-full bg-tray px-2.5 py-1 text-[12px] font-semibold text-muted">Try {attempt}</span>}
            </div>
            {verdict.lines.length > 0 && (
              <ul className="mt-3 grid gap-1.5">
                {verdict.lines.map((l, i) => (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 + i * 0.07 }}
                    className="flex items-start gap-2.5 text-[15px] leading-relaxed"
                  >
                    <span className={`mt-[7px] h-2 w-2 shrink-0 rounded-full ${l.tone === "ok" ? "bg-ok" : l.tone === "wrong" ? "bg-wrong" : "bg-ink/40"}`} aria-hidden />
                    <span>{l.text}</span>
                  </motion.li>
                ))}
              </ul>
            )}

            {!verdict.correct && !gaveUp && phase === "reveal" && (
              <motion.div data-coach={`fb-${id}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="mt-5 flex flex-wrap items-center gap-3 rounded-[22px] border-2 border-dashed border-red/30 p-4">
                <p className="min-w-[200px] flex-1 text-[15px] leading-snug">
                  <strong>Try again.</strong> Change what the red lines point to, then lock it in again{attempt >= 2 ? " — you're close" : ""}.
                </p>
                <button onClick={retry} className="btn-primary">
                  Try again
                </button>
                {attempt >= 3 && (
                  <button onClick={giveUp} className="rounded-full border border-line px-4 py-2.5 text-[14px] font-semibold text-muted hover:border-ink hover:text-ink">
                    Show me why
                  </button>
                )}
              </motion.div>
            )}
            {(verdict.correct || gaveUp) && (
            <div data-coach={`why-${id}`} className="mt-4 rounded-[22px] bg-cream-2 p-5 sm:p-6">
              <p className="text-[15px] font-semibold text-red-2">Why it works</p>
              <div className="mt-2 text-[16.5px] leading-relaxed">{why}</div>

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
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 text-[15px] leading-snug transition-[border-color,background-color] ${had[p.id] ? "border-ok bg-ok-tint" : "border-line bg-tray hover:border-ink/40"} ${phase === "done" ? "cursor-default" : ""}`}
                      >
                        <input type="checkbox" className="sr-only" checked={!!had[p.id]} disabled={phase === "done"} onChange={() => setHad((h) => ({ ...h, [p.id]: !h[p.id] }))} />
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
            </div>
            )}
            {phase !== "done" && (verdict.correct || gaveUp) && (
              <button onClick={finish} className="btn-primary mt-5">
                {writes ? "Done comparing" : "Continue"}
              </button>
            )}
          </motion.div>
        )}
      </div>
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
        <motion.circle cx="10" cy="10" r="8" fill="none" stroke={ok ? "var(--ok)" : "var(--ink)"} strokeWidth="2.5" strokeLinecap="round" strokeDasharray={2 * Math.PI * 8} animate={{ strokeDashoffset: (1 - pct) * 2 * Math.PI * 8 }} transition={{ duration: 0.2 }} />
      </svg>
      {ok ? "Good — that's a full sentence." : "Write a full sentence to continue."}
    </span>
  );
}

/** A small food picture used across tasks. */
export function Pic({ src, className = "h-14 w-14", alt = "" }: { src: string; className?: string; alt?: string }) {
  return <img src={src} alt={alt} draggable={false} className={`illus pointer-events-none select-none object-contain ${className}`} />;
}

/**
 * Practice inside the Learn slides (identical for A and B, no writing):
 * try it → check → feedback; if it isn't right yet, fix it and check again.
 * Calls onDone the first time it's right (opens the slide's Next).
 */
export function PracticeFrame<T>({
  id,
  kc,
  prompt,
  children,
  grade,
  why,
  onDone,
  checkLabel = "Check",
}: {
  id: string;
  kc: KC;
  prompt?: string;
  children: (api: TaskApi<T>) => React.ReactNode;
  grade: (a: T) => Verdict;
  why?: React.ReactNode;
  onDone?: () => void;
  checkLabel?: string;
}) {
  const [answer, setAnswer] = useState<T | null>(null);
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<Phase>("answer");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [attempt, setAttempt] = useState(1);
  const told = useRef(false);
  const api: TaskApi<T> = {
    phase,
    answer,
    revealed: phase !== "answer",
    locked: phase !== "answer",
    set: (a, r) => {
      if (phase !== "answer") return;
      setAnswer(a);
      setReady(r);
    },
  };
  function check() {
    const v = grade(answer as T);
    setVerdict(v);
    setPhase(v.correct ? "done" : "reveal");
    track({ phase: "learn", screen: id, event_type: "answer", item_id: id, kc, response: answer, correct: v.correct, attempt, meta: { step: "practice", final: true } });
    if (v.correct && !told.current) {
      told.current = true;
      onDone?.();
      coachSay({ text: attempt > 1 ? "Got it that time!" : "Nice — that's it.", mood: "happy" });
    } else if (!v.correct) coachSay({ text: "Not yet. Fix what's marked and check again.", mood: "encourage" });
  }
  return (
    <div className="w-full">
      {prompt && <p className="mb-3 text-[15.5px] font-semibold leading-snug">{prompt}</p>}
      {children(api)}
      {phase === "answer" && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button onClick={check} disabled={!ready} className="btn-primary !px-5 !py-2.5 !text-[14.5px]">
            {checkLabel}
          </button>
          {attempt > 1 && <span className="text-[13px] font-semibold text-red-2">Try {attempt}</span>}
        </div>
      )}
      <AnimatePresence>
        {phase !== "answer" && verdict && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`mt-4 rounded-[20px] p-4 ${verdict.correct ? "bg-ok-tint" : "bg-wrong-tint"}`}>
            <p className="flex items-center gap-2 text-[15.5px] font-semibold">
              <span className={`grid h-7 w-7 place-items-center rounded-full text-white ${verdict.correct ? "bg-ok" : "bg-wrong"}`}>{verdict.correct ? "✓" : "!"}</span>
              {verdict.headline ?? (verdict.correct ? "That's it." : "Not yet.")}
            </p>
            <ul className="mt-2 grid gap-1">
              {verdict.lines.map((l, i) => (
                <li key={i} className="flex items-start gap-2 text-[14px] leading-snug">
                  <span className={`mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full ${l.tone === "ok" ? "bg-ok" : l.tone === "wrong" ? "bg-wrong" : "bg-ink/40"}`} />
                  {l.text}
                </li>
              ))}
            </ul>
            {verdict.correct && why && <div className="mt-3 rounded-xl bg-tray/80 p-3 text-[14.5px] leading-relaxed">{why}</div>}
            {!verdict.correct && (
              <button
                onClick={() => {
                  setAttempt((a) => a + 1);
                  setPhase("answer");
                }}
                className="btn-primary mt-3 !px-5 !py-2.5 !text-[14.5px]"
              >
                Fix it and check again
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
