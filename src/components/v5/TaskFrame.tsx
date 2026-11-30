"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Condition } from "@/lib/session";
import type { KC } from "@/content/kcs";
import { track } from "@/lib/track";
import { coachSay } from "@/lib/coach";
import { TASK_INTRO } from "@/content/coach";
import { VersionPill } from "@/components/ab/version";

/*
  v7 · the ONE place the two study versions differ. Every scored item in the
  module (practice P1–P5 inside the slides and tasks T1–T5) runs through here.

  Both versions, at most two tries:
    try 1 → wrong → one hint (points at what to look at, never which choice is
            wrong or what the answer is) → change it → try 2
    try 2 → wrong → the answer is shown with the reason and key points
    any try right → the reason and key points
  Version B only: after locking the FIRST try and before any feedback, write a
  short explanation; at the end, tick which key points it made.
*/

export type Phase = "answer" | "explain" | "hint" | "reveal" | "done";
export interface Verdict {
  correct: boolean;
  /** Short neutral headline, e.g. "5 of 8 complete". Must not name what is wrong. */
  headline?: string;
  /** One-line hint shown after a first wrong try (overrides the frame's hint). */
  hint?: string;
  /** Detailed per-choice lines; shown only once the item is finished. */
  lines?: { tone: "ok" | "wrong" | "info"; text: string }[];
}
export interface TaskApi<T> {
  phase: Phase;
  answer: T | null;
  set: (a: T | null, ready: boolean) => void;
  /** True once the item is finished (right, or answer shown): draw ✓ / ✗ marks. */
  revealed: boolean;
  /** True when the answer is being shown after two tries: interactives may show the correct state. */
  solved: boolean;
  locked: boolean;
  attempt: number;
}

const CondCtx = createContext<Condition>("A");
export const ConditionProvider = CondCtx.Provider;
export const useCondition = () => useContext(CondCtx);

const MIN_CHARS = 12;

export function TaskFrame<T>({
  id,
  kc,
  condition: condProp,
  who,
  portrait,
  scenario,
  prompt,
  children,
  grade,
  hint = "Look again at what the question asks, and change what doesn't fit.",
  solution,
  explainPrompt = "Which idea does your choice use, and why does it help here?",
  scaffold,
  why,
  points,
  onDone,
  lockLabel,
  variant = "card",
  explain = true,
}: {
  id: string;
  kc: KC;
  condition?: Condition;
  who?: string;
  portrait?: string;
  scenario?: React.ReactNode;
  prompt: string;
  children: (api: TaskApi<T>) => React.ReactNode;
  grade: (a: T) => Verdict;
  hint?: string;
  solution?: React.ReactNode;
  explainPrompt?: string;
  scaffold?: string;
  why: React.ReactNode;
  points: { id: string; text: string }[];
  onDone: () => void;
  lockLabel?: string;
  variant?: "card" | "inline";
  /** false = identical for both versions (no writing step), e.g. the transfer task. */
  explain?: boolean;
}) {
  const ctxCond = useCondition();
  const condition = condProp ?? ctxCond;
  // A/B differ only in the Try-it tasks: practice inside the Learn slides is the same for everyone
  const writes = condition === "B" && explain && variant !== "inline";
  const inline = variant === "inline";
  const [answer, setAnswer] = useState<T | null>(null);
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<Phase>("answer");
  const [text, setText] = useState("");
  const [had, setHad] = useState<Record<string, boolean>>({});
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [attempt, setAttempt] = useState(1);
  const [wrote, setWrote] = useState(false);
  const shownAt = useRef(0);
  const stageAt = useRef(0);
  const writeRef = useRef<HTMLTextAreaElement>(null);
  const fbRef = useRef<HTMLDivElement>(null);
  const edits = useRef(0);

  useEffect(() => {
    shownAt.current = performance.now();
    stageAt.current = performance.now();
    const intro = TASK_INTRO[id];
    if (!intro) return;
    const t = setTimeout(() => coachSay({ id: `task-${id}`, text: intro, mood: "neutral", gesture: "point", target: `[data-coach="task-${id}"]` }), 900);
    return () => clearTimeout(t);
  }, [id]);
  // a gentle nudge if nothing has happened on this item for a while
  const edited = useRef(performance.now());
  useEffect(() => {
    if (phase !== "answer") return;
    let said = false;
    const t = setInterval(() => {
      if (said || performance.now() - edited.current < 25000) return;
      const el = document.querySelector(`[data-coach="task-${id}"]`)?.getBoundingClientRect();
      if (!el || el.bottom < 0 || el.top > window.innerHeight) return;
      said = true;
      coachSay({ id: "task-idle", text: "Take your time. Try one change, and see what happens.", mood: "encourage", gesture: "nod" });
    }, 2000);
    return () => clearInterval(t);
  }, [phase, id]);

  const finished = phase === "reveal" || phase === "done";
  const solved = finished && !!verdict && !verdict.correct;
  const api: TaskApi<T> = {
    phase,
    answer,
    revealed: finished,
    solved,
    locked: phase !== "answer",
    attempt,
    set: (a, r) => {
      if (phase !== "answer") return;
      edits.current++;
      edited.current = performance.now();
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
      coachSay({ id: "explain", text: "Before you see how it went, tell me which idea you used, and why.", mood: "think", gesture: "write" });
      setTimeout(() => {
        writeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        writeRef.current?.focus({ preventScroll: true });
      }, 320);
    } else judge();
  }

  function submitExplanation() {
    track({ phase: "learn", screen: id, event_type: "answer", item_id: `${id}-explain`, kc, response: text.trim(), correct: null, duration_ms: performance.now() - stageAt.current, meta: { step: "explain", version: "B", chars: text.trim().length } });
    setWrote(true);
    judge();
  }

  function judge() {
    const v = grade(answer as T);
    setVerdict(v);
    const final = v.correct || attempt >= 2;
    track({ phase: "learn", screen: id, event_type: "answer", item_id: id, kc, response: answer, correct: v.correct, attempt, duration_ms: performance.now() - shownAt.current, meta: { step: "task", version: condition, final, shown_answer: !v.correct && attempt >= 2 } });
    stageAt.current = performance.now();
    setPhase(final ? "reveal" : "hint");
    setTimeout(() => {
      fbRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      if (v.correct) coachSay({ id: attempt > 1 ? "right-2" : "right-1", text: attempt > 1 ? "There it is. Here's why that works." : "Yes, that's it. Here's why it works.", mood: "happy", gesture: "cheer", target: `[data-coach="why-${id}"]` });
      else if (attempt >= 2) coachSay({ id: "show-answer", text: "Let's look at it together. Here's the answer, and why.", mood: "encourage", gesture: "shrug", target: `[data-coach="why-${id}"]` });
      else coachSay({ id: "hint", text: "Not quite yet. Here's a hint.", mood: "think", gesture: "think", target: `[data-coach="fb-${id}"]` });
    }, 450);
  }

  function retry() {
    track({ phase: "learn", screen: id, event_type: "click", item_id: `${id}-retry`, kc, attempt, meta: { step: "retry", version: condition } });
    setAttempt(2);
    setPhase("answer");
    setTimeout(() => document.querySelector(`[data-coach="task-${id}"]`)?.scrollIntoView({ behavior: "smooth", block: inline ? "center" : "start" }), 120);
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
      meta: writes ? { step: "self_check", version: "B", points: points.length, ticked: points.filter((p) => had[p.id]).length, none: !!had.__none, shown_answer: solved } : { step: "read_feedback", version: "A", shown_answer: solved },
    });
    setPhase("done");
    onDone();
  }

  const body = (
    <>
      {children(api)}

      {phase === "answer" && (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {attempt > 1 && <span className="rounded-full bg-wrong-tint px-3 py-1.5 text-[13px] font-semibold text-red-2">Second try</span>}
          <button onClick={lock} disabled={!ready} className={`btn-primary ${inline ? "!px-5 !py-2.5 !text-[15px]" : ""}`}>
            {lockLabel ?? (inline ? "Check" : "Lock in my answer")}
          </button>
          {!ready && <span className="text-[14px] text-muted">Finish to check.</span>}
        </div>
      )}

      {/* Version B only: write before any feedback (first try only) */}
      <AnimatePresence>
        {phase === "explain" && (
          <motion.div key="write" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35, ease: [0.3, 0.7, 0.2, 1] }} className="overflow-hidden">
            <div className="mt-6 rounded-[22px] border-2 border-red/25 bg-porcelain p-5">
              <label htmlFor={`${id}-write`} className="flex items-center gap-2 text-[16.5px] font-semibold leading-snug">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-red text-[13px] font-bold text-white" aria-hidden>
                  ✎
                </span>
                {explainPrompt}
              </label>
              {scaffold && <p className="mt-1.5 text-[14px] text-muted">{scaffold}</p>}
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

      {/* First wrong try: a hint only */}
      <AnimatePresence>
        {phase === "hint" && verdict && (
          <motion.div
            ref={fbRef}
            data-coach={`fb-${id}`}
            key="hint"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35, ease: [0.3, 0.7, 0.2, 1] }}
            className="mt-6 scroll-mb-28 rounded-[22px] bg-wrong-tint p-4 sm:p-5"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-tray text-[16px]" aria-hidden>
                💡
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[16px] font-semibold">{verdict.headline ?? "Not quite yet."}</p>
                <p className="mt-1 text-[15.5px] leading-relaxed">{verdict.hint ?? hint}</p>
              </div>
            </div>
            <button onClick={retry} className="btn-primary mt-4">
              Change my answer
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Finished: right, or the answer after two tries. Identical for A and B. */}
      {finished && verdict && (
        <motion.div ref={fbRef} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.15, ease: [0.3, 0.7, 0.2, 1] }} className="mt-6 scroll-mb-28">
          <div className={`flex items-center gap-3 rounded-[20px] px-4 py-3 ${verdict.correct ? "bg-ok-tint" : "bg-cream-2"}`}>
            <motion.span
              className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-[17px] font-bold text-white ${verdict.correct ? "bg-ok" : "bg-ink"}`}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.25 }}
            >
              {verdict.correct ? "✓" : "→"}
            </motion.span>
            <p className="flex-1 text-[16.5px] font-semibold">{verdict.correct ? verdict.headline ?? "That works." : "Here's the answer."}</p>
          </div>
          {!verdict.correct && solution && <div className="mt-3 rounded-[20px] border border-line bg-tray p-4 text-[15.5px] leading-relaxed">{solution}</div>}
          {verdict.lines && verdict.lines.length > 0 && (
            <ul className="mt-3 grid gap-1.5">
              {verdict.lines.map((l, i) => (
                <motion.li key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 + i * 0.06 }} className="flex items-start gap-2.5 text-[15px] leading-relaxed">
                  <span className={`mt-[7px] h-2 w-2 shrink-0 rounded-full ${l.tone === "ok" ? "bg-ok" : l.tone === "wrong" ? "bg-wrong" : "bg-ink/40"}`} aria-hidden />
                  <span>{l.text}</span>
                </motion.li>
              ))}
            </ul>
          )}

          <div data-coach={`why-${id}`} className="mt-4 rounded-[22px] bg-cream-2 p-5 sm:p-6">
            <p className="text-[15px] font-semibold text-red-2">Why</p>
            <div className="mt-2 text-[16.5px] leading-relaxed">{why}</div>

            {writes && text && (
              <div className="mt-4 rounded-2xl border border-line bg-tray p-4">
                <p className="text-[13px] font-semibold text-muted">You wrote</p>
                <p className="mt-1 text-[15.5px] leading-relaxed">&ldquo;{text.trim()}&rdquo;</p>
              </div>
            )}

            <p className="mt-4 text-[14.5px] font-semibold">{writes ? "Which of these did your explanation say?" : "Key points"}</p>
            <ul className="mt-2 grid gap-2">
              {points.map((p) =>
                writes ? (
                  <li key={p.id}>
                    <label className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 text-[15px] leading-snug transition-[border-color,background-color] duration-200 ${had[p.id] ? "border-ok bg-ok-tint" : "border-line bg-tray hover:border-ink/40"} ${phase === "done" ? "cursor-default" : ""}`}>
                      <input type="checkbox" className="sr-only" checked={!!had[p.id]} disabled={phase === "done"} onChange={() => setHad((h) => ({ ...h, [p.id]: !h[p.id], __none: false }))} />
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
              {writes && (
                <li>
                  <label className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 text-[15px] leading-snug transition-[border-color,background-color] duration-200 ${had.__none ? "border-ink/50 bg-cream-2" : "border-dashed border-line bg-tray hover:border-ink/40"} ${phase === "done" ? "cursor-default" : ""}`}>
                    <input type="checkbox" className="sr-only" checked={!!had.__none} disabled={phase === "done"} onChange={() => setHad((h): Record<string, boolean> => (h.__none ? {} : { __none: true }))} />
                    <span className={`mark square mt-0.5 ${had.__none ? "on" : ""}`} aria-hidden />
                    <span>None of these</span>
                  </label>
                </li>
              )}
            </ul>
            {writes && had.__none && (
              <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-[14px] leading-relaxed text-muted">
                That&rsquo;s fine. Read the Why above once more: next time, try to name the idea and say why it helps here.
              </motion.p>
            )}
          </div>
          {phase !== "done" && (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button onClick={finish} disabled={writes && !Object.values(had).some(Boolean)} className="btn-primary disabled:cursor-not-allowed disabled:opacity-40">
                {writes ? "Done comparing" : "Continue"}
              </button>
              {writes && !Object.values(had).some(Boolean) && <span className="text-[13.5px] text-muted">Tick what your explanation said, or &ldquo;None of these&rdquo;.</span>}
            </div>
          )}
        </motion.div>
      )}
    </>
  );

  if (inline)
    return (
      <div data-coach={`task-${id}`} className="w-full rounded-[26px] bg-tray p-4 shadow-[0_1px_0_rgba(17,0,0,0.04)] sm:p-5" aria-labelledby={`${id}-title`}>
        <div className="mb-3 flex flex-col-reverse items-start justify-between gap-2 sm:flex-row sm:gap-3">
          <p id={`${id}-title`} className="text-[16px] font-semibold leading-snug">
            {prompt}
          </p>
        </div>
        {body}
      </div>
    );

  return (
    <section className="relative overflow-hidden rounded-[30px] bg-tray shadow-[0_1px_0_rgba(17,0,0,0.04)]" aria-labelledby={`${id}-title`}>
      <div data-coach={`task-${id}`} className="relative border-b border-line bg-cream-2/70 px-5 pb-5 pt-5 sm:px-8 sm:pt-6 xl:pr-[370px]">
        <div data-bo-spot={`task-${id}`} className="pointer-events-none absolute right-6 top-5 hidden h-[118px] w-[330px] xl:block" aria-hidden />
        <div className="flex items-start gap-4">
          {portrait && (
            <motion.img
              src={portrait}
              alt=""
              className="illus h-20 w-20 shrink-0 rounded-full bg-tray object-cover object-top ring-4 ring-tray sm:h-24 sm:w-24"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5, ease: [0.3, 0.7, 0.2, 1] }}
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {who && <p className="text-[14px] font-semibold text-red-2">{who}</p>}
              {explain && <VersionPill v={condition} className="shrink-0" />}
            </div>
            {scenario && <div className="mt-1.5 text-[16px] leading-relaxed">{scenario}</div>}
          </div>
        </div>
        <h3 id={`${id}-title`} className="font-display mt-4 text-[clamp(20px,2.3vw,26px)] font-bold leading-tight">
          {prompt}
        </h3>
      </div>
      <div className="px-5 pb-6 pt-5 sm:px-8 sm:pb-8">{body}</div>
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
      {ok ? "Ready when you are." : "Write a sentence or two."}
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
    solved: false,
    attempt,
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
              {(verdict.lines ?? []).map((l, i) => (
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
