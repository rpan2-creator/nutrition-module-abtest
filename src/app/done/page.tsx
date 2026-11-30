"use client";

import { Bowl } from "@/components/BoArt";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { FlowHeader, Button, useFlowGuard } from "@/components/Shell";
import { usePreview } from "@/components/ab/version";
import { answersKey, StoredAnswer } from "@/components/TestRunner";
import { FORM_A, FORM_B, TestItem } from "@/content/tests";
import { KCS } from "@/content/kcs";
import { clearSession } from "@/lib/session";

function load(which: "pre" | "post"): { form: string; answers: StoredAnswer[] } | null {
  try {
    const raw = localStorage.getItem(answersKey(which));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** A number that counts up from 0 once it appears. */
function CountUp({ to, delay = 0 }: { to: number; delay?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setN(to);
    let raf = 0;
    const start = performance.now() + delay * 1000;
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - start) / 700));
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, delay]);
  return <>{n}</>;
}

export default function DonePage() {
  const session = useFlowGuard("done");
  const preview = usePreview();
  const [post, setPost] = useState<{ form: string; answers: StoredAnswer[] } | null>(null);
  useEffect(() => setPost(load("post")), []);

  if (!session) return <FlowHeader phase="done" />;
  const pre = session.preScore;
  const postS = session.postScore;
  const form: TestItem[] = post?.form === "A" ? FORM_A : FORM_B;

  return (
    <>
      <FlowHeader phase="done" />
      <main className="mx-auto max-w-3xl px-5 py-12">
        <div className="flex items-center gap-5">
          <motion.div
            initial={{ scale: 0, rotate: -15 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.1 }}
            className="h-20 w-20 shrink-0 sm:h-24 sm:w-24"
          >
            <Bowl mood="happy" />
          </motion.div>
          <h1 className="font-display text-[clamp(36px,6vw,64px)] font-bold leading-[0.95]">Thanks — you&rsquo;re done.</h1>
        </div>
        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-4 inline-block rounded-[18px] rounded-tl-md border border-line bg-tray px-4 py-2.5 text-[15.5px] shadow-[0_8px_24px_-14px_rgba(42,6,6,0.4)]"
        >
          <span className="font-semibold text-red-2">Bo: </span>Nice work. Next meal, try one partner: a little vitamin C with your beans, or the tea after, not with.
        </motion.p>
        <p className="mt-4 max-w-[60ch] text-[17px] leading-relaxed text-muted">
          Here&rsquo;s how your two checks compare. The written answer isn&rsquo;t counted in these scores.
        </p>

        <div className="mt-10 grid max-w-xl grid-cols-2 gap-4">
          {[
            ["Pre-check", pre],
            ["Post-check", postS],
          ].map(([label, s], i) => {
            const sc = s as typeof pre;
            const pct = sc && sc.total ? sc.correct / sc.total : 0;
            return (
              <div key={label as string} className="rounded-3xl bg-tray p-5">
                <p className="text-[14px] text-muted">{label as string}</p>
                <p className="font-display mt-1 text-[44px] font-bold leading-none">
                  {sc ? (
                    <>
                      <CountUp to={sc.correct} delay={0.3 + i * 0.3} />/{sc.total}
                    </>
                  ) : (
                    "—"
                  )}
                </p>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-line">
                  <motion.div className="h-full rounded-full" style={{ background: i ? "var(--red)" : "var(--muted)" }} initial={{ width: 0 }} animate={{ width: `${pct * 100}%` }} transition={{ delay: 0.3 + i * 0.3, duration: 0.8 }} />
                </div>
              </div>
            );
          })}
        </div>

        {pre && postS && postS.correct > pre.correct && (
          <motion.p
            initial={{ opacity: 0, scale: 0.8, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 16, delay: 1.3 }}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-ok-tint px-4 py-2 text-[15px] font-semibold text-ok"
          >
            +{postS.correct - pre.correct} more right than at the start
          </motion.p>
        )}

        {/* While the study is collecting data, answers stay hidden so they can't be passed on. Team previews still see them. */}
        {!preview && (
          <p className="mt-10 max-w-[60ch] rounded-2xl bg-cream-2 p-5 text-[15px] leading-relaxed">
            We&rsquo;re still collecting responses, so we aren&rsquo;t showing the answers yet. Please don&rsquo;t share the questions with
            anyone who hasn&rsquo;t done the module. Thank you for helping with our study.
          </p>
        )}
        {post && preview && (
          <section className="mt-14">
            <h2 className="font-display text-[28px] font-bold">Post-check answers</h2>
            <ol className="mt-6 grid gap-3">
              {form.map((item) => {
                const a = post.answers.find((x) => x.id === item.id);
                const tone = a?.correct === true ? "var(--ok)" : a?.correct === false && !a?.skipped ? "var(--wrong)" : "var(--line)";
                return (
                  <li key={item.id} className="rounded-2xl bg-tray p-5" style={{ boxShadow: `inset 4px 0 0 ${tone}` }}>
                    <p className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted">
                      <span>{KCS[item.kc]}</span>
                      <span className={`font-semibold ${a?.correct === true ? "text-ink" : a?.correct === false && !a?.skipped ? "text-red" : "text-muted"}`}>
                        {a?.skipped ? "Skipped" : a?.correct === true ? "✓ Correct" : a?.correct === false ? "Not correct" : item.type === "text" ? "Not scored" : "—"}
                      </span>
                    </p>
                    <p className="mt-1 text-[16px] font-semibold leading-snug">{item.prompt}</p>
                    <p className="mt-2 text-[15px] leading-relaxed text-muted">{item.explanation}</p>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        <aside className="mt-12 rounded-2xl bg-cream-2 p-5 text-[15px] leading-relaxed">
          <p className="font-semibold">This module teaches general nutrition ideas, not personal advice.</p>
          <p className="mt-1 text-muted">
            Needs differ with health conditions, allergies, medications, training, and goals. For a plan that fits you, talk with a Registered Dietitian. You
            can find one at <a className="underline" href="https://www.eatright.org/find-a-nutrition-expert" target="_blank" rel="noreferrer">eatright.org</a>.
          </p>
        </aside>

        <div className="mt-14 flex flex-wrap gap-3 border-t border-line pt-6">
          <Button
            variant="quiet"
            onClick={() => {
              clearSession();
              ["pre", "post"].forEach((w) => localStorage.removeItem(`nm-answers-${w}`));
              window.location.href = "/";
            }}
          >
            Start over on this device
          </Button>
        </div>
      </main>
    </>
  );
}
