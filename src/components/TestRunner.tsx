"use client";

import { IDEA_SCENES } from "@/components/home/BigIdeas";
import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FlowHeader, Button, useFlowGuard } from "@/components/Shell";
import { Options } from "@/components/items/Options";
import { formFor, isCorrect, TestItem, UNSURE, UNSURE_OPTION } from "@/content/tests";
import { completePhase } from "@/lib/flow";
import { track } from "@/lib/track";

export interface StoredAnswer {
  id: string;
  /** Final answer: the one that is scored. */
  answer: unknown;
  correct: boolean | null;
  skipped?: boolean;
  /** True when the learner chose "I'm not sure" (scored as incorrect). */
  unsure?: boolean;
  /** The answer given the first time through, before any "Previous question". */
  first_answer?: unknown;
  first_correct?: boolean | null;
  /** True if the learner went back and changed this answer. */
  changed?: boolean;
  /** Time on this question across all visits, in ms. */
  time_ms?: number;
}

export function answersKey(which: "pre" | "post") {
  return `nm-answers-${which}`;
}

/** In-progress test: lets a learner who reloads continue at the same question. */
function progressKey(which: "pre" | "post") {
  return `nm-progress-${which}`;
}

/**
 * One question per screen, no feedback. Logs answer, changes, and time per item.
 * "Previous question" goes back ONE step, only from the newest question, so a later
 * question can't be used to rethink answers several questions back. The final
 * answer is scored; the first answer and whether it changed are kept too.
 */
const KC_IDEA: Record<string, number> = { energy_density: 0, fat_types: 3, micronutrient_source: 0, energy_calc: 0, multi_roles: 0, digestion_speed: 1, snack_pairing: 1, causal_justification: 1, storage: 2, protein_spread: 2, energy_use: 2, calorie_density: 3, hidden_energy: 3, portion_estimation: 3, needs_timing: 4, transfer: 4, hydration: 4 };

export default function TestRunner({ which }: { which: "pre" | "post" }) {
  const router = useRouter();
  const session = useFlowGuard(which);
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState<string | string[] | null>(null);
  const [answers, setAnswers] = useState<StoredAnswer[]>([]);
  const shownAt = useRef(0);
  const changes = useRef(0);
  const answersRef = useRef<StoredAnswer[]>([]);
  answersRef.current = answers;
  /** What was selected on the newest question when the learner went back, restored on return. */
  const draft = useRef<{ index: number; value: string | string[] | null } | null>(null);

  const order = session?.order;
  const form = useMemo(() => (order ? formFor(order, which) : null), [order, which]);
  const item: TestItem | undefined = form?.form[index];
  const [restored, setRestored] = useState(false);

  // Resume after a reload instead of starting over at question 1.
  useEffect(() => {
    if (!form || restored) return;
    try {
      const saved = JSON.parse(localStorage.getItem(progressKey(which)) ?? "null");
      if (saved?.form === form.name && Array.isArray(saved.answers) && saved.answers.length < form.form.length) {
        setAnswers(saved.answers);
        setIndex(saved.answers.length);
      }
    } catch {}
    setRestored(true);
  }, [form, which, restored]);

  useEffect(() => {
    if (!item || !form || !restored) return;
    shownAt.current = performance.now();
    changes.current = 0;
    const prev = answersRef.current[index];
    const empty = item.type === "multi" ? [] : item.type === "text" ? "" : null;
    if (prev) setValue(prev.answer as string | string[] | null);
    else if (draft.current?.index === index) {
      setValue(draft.current.value);
      draft.current = null;
    } else setValue(empty);
    track({
      phase: which,
      screen: `${which}-${item.id}`,
      event_type: "page_view",
      item_id: item.id,
      kc: item.kc,
      meta: { form: form.name, position: index + 1, revisit: Boolean(prev) },
    });
  }, [item, form, index, which, restored]);

  if (!session || !form || !item) {
    return <FlowHeader phase={which} />;
  }

  const total = form.form.length;
  const ready =
    item.type === "text" ? typeof value === "string" && value.trim().length > 0 :
    item.type === "multi" ? Array.isArray(value) && value.length > 0 : value !== null;
  const revisiting = index < answers.length;
  // One step back, and only from the newest question.
  const canGoBack = index > 0 && index === answers.length;

  function back() {
    if (!canGoBack || !item || !form) return;
    draft.current = { index, value };
    track({
      phase: which,
      screen: `${which}-${item.id}`,
      event_type: "back",
      item_id: item.id,
      kc: item.kc,
      duration_ms: performance.now() - shownAt.current,
      meta: { form: form.name, position: index + 1, to: form.form[index - 1].id },
    });
    setIndex(index - 1);
    window.scrollTo({ top: 0 });
  }

  // Every question must be answered: there is no skip, and Next stays disabled until there is an answer.
  async function next() {
    if (!item || !form || !session || !ready) return;
    const correct = isCorrect(item, value);
    const unsure = value === UNSURE || (Array.isArray(value) && value.includes(UNSURE));
    const elapsed = performance.now() - shownAt.current;
    const prev = answers[index];
    track({
      phase: which,
      screen: `${which}-${item.id}`,
      event_type: "answer",
      item_id: item.id,
      kc: item.kc,
      response: value,
      correct,
      attempt: changes.current,
      duration_ms: elapsed,
      meta: { form: form.name, position: index + 1, revisit: Boolean(prev), unsure },
    });
    const firstAnswer = prev ? (prev.first_answer ?? prev.answer) : value;
    const entry: StoredAnswer = {
      id: item.id,
      answer: value,
      correct,
      skipped: false,
      unsure,
      first_answer: firstAnswer,
      first_correct: prev ? (prev.first_correct ?? prev.correct) : correct,
      changed: JSON.stringify(firstAnswer) !== JSON.stringify(value),
      time_ms: Math.round((prev?.time_ms ?? 0) + elapsed),
    };
    const all = prev ? answers.map((a, i) => (i === index ? entry : a)) : [...answers, entry];
    setAnswers(all);
    try {
      localStorage.setItem(progressKey(which), JSON.stringify({ form: form.name, answers: all }));
    } catch {}
    if (index + 1 < total) {
      setIndex(index + 1);
      window.scrollTo({ top: 0 });
      return;
    }
    const scored = all.filter((a) => a.correct !== null);
    const score = { correct: scored.filter((a) => a.correct).length, total: scored.length };
    try {
      localStorage.setItem(answersKey(which), JSON.stringify({ form: form.name, answers: all }));
      localStorage.removeItem(progressKey(which));
    } catch {}
    // The whole answer sheet is saved with the participant, one entry per question.
    const sheet = all.map((a) => ({ ...a, skipped: Boolean(a.skipped) }));
    await completePhase(
      session,
      which,
      which === "pre" ? "learn" : "done",
      which === "pre" ? { preScore: score } : { postScore: score },
      which === "pre"
        ? { pre_correct: score.correct, pre_total: score.total, pre_answers: sheet }
        : { post_correct: score.correct, post_total: score.total, post_answers: sheet },
    );
    router.push(which === "pre" ? "/learn" : "/survey");
  }

  return (
    <>
      <FlowHeader phase={which} right={`Question ${index + 1} of ${total}`} />
      <main className="mx-auto max-w-3xl px-5 py-10 sm:py-14">
        <div className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
          <div className="h-full rounded-full bg-red transition-[width] duration-300" style={{ width: `${((index + 1) / total) * 100}%` }} />
        </div>
        <p className="mt-6 text-[14px] text-muted">
          {which === "pre" ? "Pre-check" : "Post-check"} · Answer each question, or pick &ldquo;I&rsquo;m not sure&rdquo;. No feedback until the end.
        </p>
        {(() => {
          const sc = IDEA_SCENES[KC_IDEA[item.kc] ?? 0];
          return (
            <motion.div key={item.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative mt-4 overflow-hidden rounded-[26px] px-5 py-5 sm:px-6" style={{ background: sc.bg, color: sc.fg }}>
              <p aria-hidden className="font-giant pointer-events-none absolute -bottom-3 -right-2 select-none text-[clamp(72px,14vw,130px)] opacity-[.13]">
                {sc.word}
              </p>
              <p className="relative text-[12.5px] font-semibold" style={{ color: sc.accent }}>
                Big idea {sc.n} · {sc.title}
              </p>
              <h1 className="font-display relative mt-1.5 text-[clamp(22px,3vw,29px)] font-bold leading-snug">{item.prompt}</h1>
            </motion.div>
          );
        })()}
        {(item.images ?? (item.image ? [item.image] : [])).length > 0 && (
          <div className="mt-6 flex flex-wrap items-end gap-4 sm:gap-6">
            {(item.images ?? [item.image!]).map((src, k) => (
              <motion.figure
                key={`${item.id}-${src}`}
                className="flex flex-col items-center"
                initial={{ opacity: 0, y: 14, rotate: -4 }}
                animate={{ opacity: 1, y: 0, rotate: 0 }}
                transition={{ type: "spring", stiffness: 220, damping: 16, delay: 0.08 + k * 0.08 }}
              >
                <img src={src} alt="" className={`illus ${item.images && item.images.length > 1 ? "h-24 w-24 sm:h-36 sm:w-36" : "h-36 w-36 sm:h-44 sm:w-44"}`} />
                {item.imageLabels?.[k] && <figcaption className="mt-1 rounded-full bg-tray px-3 py-1 text-[13px] font-semibold">{item.imageLabels[k]}</figcaption>}
              </motion.figure>
            ))}
          </div>
        )}
        <div className="mt-8">
          {item.type === "text" ? (
            <textarea
              value={typeof value === "string" ? value : ""}
              onChange={(e) => {
                changes.current++;
                setValue(e.target.value);
              }}
              placeholder={item.placeholder}
              rows={4}
              className="w-full rounded-2xl border border-line bg-tray p-4 text-[16px] leading-relaxed focus:border-ink focus:outline-none"
            />
          ) : (
            <Options
              name={item.id}
              options={[...item.options, UNSURE_OPTION]}
              multiple={item.type === "multi"}
              value={value}
              onChange={(v) => {
                changes.current++;
                setValue(v);
              }}
            />
          )}
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
          {canGoBack ? (
            <button
              onClick={back}
              className="rounded-full px-4 py-2.5 text-[15px] font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
            >
              ← Previous question
            </button>
          ) : (
            <span className="text-[14px] text-muted">{revisiting ? "You can change your answer, then continue." : ""}</span>
          )}
          <div className="flex items-center gap-4">
          {!ready && <p className="text-[14px] text-muted">{item.type === "text" ? "Write an answer to continue" : "Choose an answer to continue"}</p>}
          <Button onClick={() => next()} disabled={!ready}>
            {index + 1 < total ? "Next question" : which === "pre" ? "Finish and start learning" : "Submit post-check"}
          </Button>
          </div>
        </div>
      </main>
    </>
  );
}
