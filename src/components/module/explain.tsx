"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { KC } from "@/content/kcs";
import type { Condition } from "@/lib/session";
import { track } from "@/lib/track";
import { VersionPill } from "@/components/ab/version";
import { coachSay } from "@/lib/coach";

/**
 * The one step that differs between the two study versions. It sits on the same
 * page, right under the practice feedback (which gives right/wrong and the numbers,
 * not the reason). This box gives the reason.
 *
 * Version A reads the model explanation.
 * Version B writes one sentence first, then sees the same model explanation and
 * ticks which of its key points their own sentence already covers.
 *
 * Both versions see exactly the same model text and the same frame, so a learner
 * can't tell which version they are in. Every step is timed and logged.
 */

export interface ModelPoint {
  /** Stable id used in the logs. */
  id: string;
  text: string;
}

const MIN_CHARS = 15;

export function ExplainStep({
  id,
  kc,
  condition,
  prompt,
  chain,
  model,
  points,
  onDone,
}: {
  id: string;
  kc: KC;
  condition: Condition;
  /** Version B's question. */
  prompt: string;
  /** The reasoning chain shown under B's question. */
  chain: string;
  /** The model explanation, identical for both versions. */
  model: string;
  /** The model explanation split into 2–3 key points, for B's self-check. */
  points: ModelPoint[];
  onDone: () => void;
}) {
  const shownAt = useRef(performance.now());
  const comparedAt = useRef(0);
  const [text, setText] = useState("");
  const [compared, setCompared] = useState(false);
  const [had, setHad] = useState<Record<string, boolean>>({});
  const [finished, setFinished] = useState(false);

  // The guide points to this box with the same words in both versions.
  useEffect(() => {
    const t = setTimeout(() => coachSay({ text: "Now the why. Take a moment with the box below.", mood: "think" }), 2600);
    return () => clearTimeout(t);
  }, []);

  function finishA() {
    setFinished(true);
    track({
      phase: "learn",
      screen: id,
      event_type: "section_complete",
      item_id: id,
      kc,
      duration_ms: performance.now() - shownAt.current,
      meta: { step: "explain", version: "A", action: "read_key_point" },
    });
    coachSay({ text: "Nice. That's the idea to carry forward.", mood: "happy" });
    onDone();
  }

  function compare() {
    comparedAt.current = performance.now();
    setCompared(true);
    track({
      phase: "learn",
      screen: id,
      event_type: "answer",
      item_id: id,
      kc,
      response: text,
      correct: null,
      duration_ms: comparedAt.current - shownAt.current,
      meta: { step: "explain", version: "B", action: "write", chars: text.trim().length },
    });
  }

  function finishB() {
    setFinished(true);
    const response = Object.fromEntries(points.map((p) => [p.id, !!had[p.id]]));
    track({
      phase: "learn",
      screen: id,
      event_type: "section_complete",
      item_id: id,
      kc,
      response,
      duration_ms: performance.now() - comparedAt.current,
      meta: {
        step: "explain",
        version: "B",
        action: "self_check",
        points: points.length,
        ticked: Object.values(response).filter(Boolean).length,
      },
    });
    coachSay({ text: "Nice. That's the idea to carry forward.", mood: "happy" });
    onDone();
  }

  const left = MIN_CHARS - text.trim().length;

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      aria-label="Why it works"
      className="rounded-[24px] border border-line bg-tray p-6 shadow-[0_1px_0_rgba(17,0,0,0.04)]"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-ink text-[13px] font-bold text-porcelain" aria-hidden>
          ?
        </span>
        <p className="text-[14px] font-semibold text-red">Why it works</p>
        <VersionPill v={condition} className="ml-auto" />
      </div>

      {condition === "A" ? (
        <>
          <p className="mt-3 max-w-[62ch] text-[17px] leading-relaxed">{model}</p>
          {!finished && (
            <button onClick={finishA} className="btn-primary mt-5">
              Continue
            </button>
          )}
        </>
      ) : (
        <>
          <p className="mt-2 text-[19px] font-semibold leading-snug">{prompt}</p>
          <p className="mt-1 text-[14px] text-muted">Try this order: {chain}.</p>
          <textarea
            value={text}
            disabled={compared}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            placeholder="Write one sentence in your own words."
            aria-describedby={`${id}-hint`}
            className="mt-4 w-full rounded-2xl border border-line bg-porcelain p-4 text-[16px] leading-relaxed transition-colors focus:border-ink focus:outline-none disabled:opacity-80"
          />
          {!compared && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button disabled={left > 0} onClick={compare} className="btn-primary">
                Compare with a model explanation
              </button>
              <span id={`${id}-hint`} className="text-[13px] text-muted" aria-live="polite">
                {left > 0 ? "Write at least one sentence to continue." : "Ready when you are."}
              </span>
            </div>
          )}
          <AnimatePresence>
            {compared && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5">
                <div className="rounded-2xl bg-cream-2 p-5">
                  <p className="text-[13px] font-semibold text-red">Model explanation</p>
                  <p className="mt-1 text-[16px] leading-relaxed">{model}</p>
                </div>
                <fieldset className="mt-5">
                  <legend className="text-[15px] font-semibold">Which of these does your sentence already say?</legend>
                  <div className="mt-2 grid gap-2">
                    {points.map((p) => {
                      const on = !!had[p.id];
                      const missed = finished && !on;
                      return (
                        <label
                          key={p.id}
                          className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 text-[15px] transition-colors ${
                            missed ? "border-red bg-wrong-tint" : on ? "border-ink bg-cream-2" : "border-line bg-porcelain hover:border-ink"
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={finished}
                            checked={on}
                            onChange={(e) => setHad((s) => ({ ...s, [p.id]: e.target.checked }))}
                            className="mt-1 h-4 w-4 shrink-0 accent-[var(--ink)]"
                          />
                          <span>
                            {p.text}
                            {missed && <span className="ml-2 text-[13px] font-semibold text-red">Add this next time</span>}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                {!finished && (
                  <button onClick={finishB} className="btn-primary mt-4">
                    Done comparing
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </motion.section>
  );
}
