"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { FlowHeader, useFlowGuard } from "@/components/Shell";
import { SCALES, SURVEY, SURVEY_FEEDBACK_ID } from "@/content/survey";
import { flushNow, track } from "@/lib/track";

/**
 * One screen of questions after the post-check, the same for everyone.
 * Each answer is saved as an event (phase "post", screen "survey", item S1–S7).
 */
export default function SurveyPage() {
  const session = useFlowGuard("done");
  const router = useRouter();
  const [ans, setAns] = useState<Record<string, number>>({});
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const missing = SURVEY.filter((q) => !ans[q.id]);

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
    await new Promise((r) => setTimeout(r, 600));
    router.push("/done");
  }

  if (!session) return <FlowHeader phase="post" />;

  return (
    <>
      <FlowHeader phase="post" right="Last step" />
      <main className="mx-auto max-w-3xl px-5 py-10 sm:py-14">
        <h1 className="font-display text-[clamp(30px,4.5vw,46px)] font-bold leading-[1.02]">A few quick questions about the module</h1>
        <p className="mt-3 text-[16px] leading-relaxed text-muted">There are no right or wrong answers. Your answers don&rsquo;t affect anything.</p>

        <ol className="mt-8 grid gap-4">
          {SURVEY.map((q, qi) => {
            const labels = SCALES[q.scale];
            const miss = tried && !ans[q.id];
            return (
              <li key={q.id} id={`q-${q.id}`} className={`scroll-mt-24 rounded-[24px] border bg-tray p-5 transition-colors ${miss ? "border-wrong" : "border-transparent"}`}>
                <fieldset>
                  <legend className="text-[16.5px] font-semibold leading-snug">
                    <span className="mr-2 text-muted tabular-nums">{qi + 1}.</span>
                    {q.text}
                  </legend>
                  <div className="mt-4 grid grid-cols-5 gap-1.5 sm:gap-2">
                    {labels.map((l, i) => {
                      const v = i + 1;
                      const on = ans[q.id] === v;
                      return (
                        <label key={v} className="group flex cursor-pointer flex-col items-center gap-1.5 text-center">
                          <input type="radio" name={q.id} value={v} checked={on} onChange={() => setAns((a) => ({ ...a, [q.id]: v }))} className="sr-only" />
                          <motion.span
                            whileTap={{ scale: 0.92 }}
                            className={`grid h-11 w-full max-w-[84px] place-items-center rounded-2xl border text-[16px] font-semibold tabular-nums transition-colors duration-200 group-has-[:focus-visible]:ring-2 group-has-[:focus-visible]:ring-ink ${on ? "border-ink bg-ink text-porcelain" : "border-line bg-porcelain group-hover:border-ink/40"}`}
                          >
                            {v}
                          </motion.span>
                          <span className={`text-[11.5px] leading-tight sm:text-[12.5px] ${on ? "font-semibold text-ink" : "text-muted"}`}>{l}</span>
                        </label>
                      );
                    })}
                  </div>
                  {miss && <p className="mt-2 text-[13.5px] font-semibold text-wrong">Please pick one.</p>}
                </fieldset>
              </li>
            );
          })}
          <li className="rounded-[24px] bg-tray p-5">
            <label htmlFor="feedback" className="text-[16.5px] font-semibold leading-snug">
              <span className="mr-2 text-muted tabular-nums">{SURVEY.length + 1}.</span>
              Any feedback on the module? <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea
              id="feedback"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              maxLength={2000}
              className="mt-3 w-full rounded-2xl border border-line bg-porcelain px-4 py-3 text-[15.5px] leading-relaxed focus:border-ink focus:outline-none"
              placeholder="What worked, what was confusing, anything you'd change."
            />
          </li>
        </ol>

        <div className="mt-7 flex flex-wrap items-center gap-4">
          <button onClick={submit} disabled={busy} className="btn-primary disabled:opacity-50">
            {busy ? "Saving…" : "Submit and see my results"}
          </button>
          <span className="text-[14px] text-muted">{missing.length ? `${SURVEY.length - missing.length} of ${SURVEY.length} answered` : "All answered"}</span>
        </div>
      </main>
    </>
  );
}
