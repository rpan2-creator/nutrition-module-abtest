"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { KCS } from "@/content/kcs";
import { FORM_A, FORM_B, kindOf, type TestItem } from "@/content/tests";
import { ACTIVE_WINDOW_MIN, TARGET_PER_GROUP } from "@/lib/tables";
import { SCALES, SURVEY, SURVEY_FEEDBACK_ID } from "@/content/survey";

/* Pre/post colors validated for CVD separation and contrast (dataviz validator). */
const PRE = "#8d7d7d";
const POST = "#a93421";

interface Participant {
  id: string;
  created_at: string;
  condition: "A" | "B";
  test_order: string;
  background: string | null;
  education: string | null;
  pre_correct: number | null;
  pre_total: number | null;
  post_correct: number | null;
  post_total: number | null;
  pre_answers: SheetEntry[] | null;
  post_answers: SheetEntry[] | null;
  pre_completed_at: string | null;
  learn_completed_at: string | null;
  post_completed_at: string | null;
}
interface SheetEntry {
  id: string;
  answer: unknown;
  correct: boolean | null;
  skipped?: boolean;
  first_answer?: unknown;
  first_correct?: boolean | null;
  changed?: boolean;
  time_ms?: number;
}
interface Event {
  id: number;
  client_ts: string | null;
  created_at: string;
  participant_id: string;
  condition: string | null;
  phase: string;
  screen: string;
  event_type: string;
  item_id: string | null;
  kc: string | null;
  response: unknown;
  correct: boolean | null;
  attempt: number | null;
  duration_ms: number | null;
  meta: Record<string, unknown> | null;
}

const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const secs = (ms: number | null) => (ms == null ? "—" : `${(ms / 1000).toFixed(1)} s`);
const minutes = (a: string | null, b: string | null) =>
  a && b ? `${((new Date(b).getTime() - new Date(a).getTime()) / 60000).toFixed(1)} min` : "—";

function toCSV(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}
function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

type Tab = "overview" | "kc" | "items" | "sheets" | "people";

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [data, setData] = useState<{ participants: Participant[]; events: Event[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<Tab>("overview");
  const [selected, setSelected] = useState<string | null>(null);
  const [hideTests, setHideTests] = useState(true);

  async function load(pw: string) {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch("/api/admin", { headers: { "x-admin-password": pw }, cache: "no-store" });
      const j = await r.json();
      if (!j.ok) throw new Error(j.reason);
      setData({ participants: j.participants, events: j.events });
      try {
        sessionStorage.setItem("nm-admin", pw);
      } catch {}
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    try {
      const pw = sessionStorage.getItem("nm-admin");
      if (pw) {
        setPassword(pw);
        load(pw);
      }
    } catch {}
  }, []);

  if (!data) {
    return (
      <main className="mx-auto max-w-md px-5 py-24">
        <h1 className="font-display text-[40px] font-bold leading-none">Research data</h1>
        <p className="mt-3 text-[15px] text-muted">For the project team. Enter the dashboard password set in Vercel.</p>
        <form
          className="mt-6 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            load(password);
          }}
        >
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-label="Dashboard password"
            className="flex-1 rounded-full border border-line bg-tray px-4 py-2.5 text-[15px] focus:border-ink focus:outline-none"
          />
          <button className="rounded-full bg-ink px-5 py-2.5 text-[15px] font-semibold text-white" disabled={loading}>
            {loading ? "Loading…" : "Open"}
          </button>
        </form>
        {error && <p className="mt-4 rounded-2xl bg-tray p-4 text-[14px] text-wrong">{error}</p>}
      </main>
    );
  }

  return <Dashboard all={data} hideTests={hideTests} setHideTests={setHideTests} password={password} load={load} tab={tab} setTab={setTab} selected={selected} setSelected={setSelected} />;
}

/** Team previews and smoke tests are kept out of the study numbers unless shown on purpose. */
const TEST_BACKGROUNDS = new Set(["preview", "direct_entry", "claude_smoke_test"]);

function Dashboard({
  all,
  hideTests,
  setHideTests,
  password,
  load,
  tab,
  setTab,
  selected,
  setSelected,
}: {
  all: { participants: Participant[]; events: Event[] };
  hideTests: boolean;
  setHideTests: (v: boolean) => void;
  password: string;
  load: (pw: string) => void;
  tab: Tab;
  setTab: (t: Tab) => void;
  selected: string | null;
  setSelected: (s: string | null) => void;
}) {
  const data = useMemo(() => {
    if (!hideTests) return all;
    const keep = new Set(all.participants.filter((p) => !TEST_BACKGROUNDS.has(p.background ?? "")).map((p) => p.id));
    return {
      participants: all.participants.filter((p) => keep.has(p.id)),
      events: all.events.filter((e) => keep.has(e.participant_id) && !e.meta?.preview),
    };
  }, [all, hideTests]);
  const hidden = all.participants.length - data.participants.length;
  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[40px] font-bold leading-none">Research data</h1>
          <p className="mt-2 text-[14px] text-muted">
            {data.participants.length} participants · {data.events.length.toLocaleString()} events
          </p>
          <label className="mt-2 flex items-center gap-2 text-[13px] text-muted">
            <input type="checkbox" checked={hideTests} onChange={(e) => setHideTests(e.target.checked)} className="accent-[var(--ink)]" />
            Hide team previews and test runs{hideTests && hidden > 0 ? ` (${hidden} hidden)` : ""}
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => load(password)} className="rounded-full border border-line bg-tray px-4 py-2 text-[14px] font-medium hover:border-ink">
            Refresh
          </button>
          <button onClick={() => download("participants.csv", toCSV(data.participants as unknown as Record<string, unknown>[]))} className="rounded-full border border-line bg-tray px-4 py-2 text-[14px] font-medium hover:border-ink">
            Download participants.csv
          </button>
          <button onClick={() => download("events.csv", toCSV(data.events as unknown as Record<string, unknown>[]))} className="rounded-full bg-ink px-4 py-2 text-[14px] font-semibold text-white">
            Download events.csv
          </button>
        </div>
      </div>

      <nav className="mt-8 flex gap-1 border-b border-line" role="tablist">
        {(
          [
            ["overview", "Overview"],
            ["kc", "By knowledge component"],
            ["items", "By item"],
            ["sheets", "Answer sheets"],
            ["people", "Participants"],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-[14px] font-medium ${tab === id ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </nav>

      <div className="mt-8">
        {tab === "overview" && <Overview data={data} />}
        {tab === "kc" && <ByKC events={data.events} />}
        {tab === "items" && <ByItem events={data.events} />}
        {tab === "sheets" && <Sheets data={data} />}
        {tab === "people" && <People data={data} selected={selected} setSelected={setSelected} />}
      </div>
    </main>
  );
}

function Overview({ data }: { data: { participants: Participant[]; events: Event[] } }) {
  const rows = (["A", "B"] as const).map((c) => {
    const ps = data.participants.filter((p) => p.condition === c);
    const done = ps.filter((p) => p.post_completed_at);
    const pre = done.map((p) => pct(p.pre_correct ?? 0, p.pre_total ?? 0));
    const post = done.map((p) => pct(p.post_correct ?? 0, p.post_total ?? 0));
    const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
    const learnMins = done
      .map((p) => (p.pre_completed_at && p.learn_completed_at ? (new Date(p.learn_completed_at).getTime() - new Date(p.pre_completed_at).getTime()) / 60000 : null))
      .filter((x): x is number => x != null);
    const ids = new Set(done.map((p) => p.id));
    // transfer item on the post-check (A14/B14): never practiced in the module
    const tr = data.events.filter((e) => ids.has(e.participant_id) && e.phase === "post" && e.kc === "transfer" && (e.event_type === "answer" || e.event_type === "skip"));
    const transfer = tr.length ? Math.round((tr.filter((e) => e.correct).length / tr.length) * 100) : null;
    // time spent writing explanations (version B only), per participant, all 5 Try-it tasks
    const perPerson = new Map<string, number>();
    for (const e of data.events) {
      const m = e.meta as Record<string, unknown> | null;
      if (!ids.has(e.participant_id) || m?.step !== "explain" || !e.duration_ms) continue;
      perPerson.set(e.participant_id, (perPerson.get(e.participant_id) ?? 0) + e.duration_ms);
    }
    const explainMins = median([...perPerson.values()].map((ms) => ms / 60000));
    return { c, started: ps.length, completed: done.length, pre: avg(pre), post: avg(post), learn: median(learnMins), transfer, explainMins };
  });
  return (
    <div>
      <p className="max-w-[70ch] text-[15px] text-muted">
        <strong className="text-ink">A</strong> = answers each of the 5 &ldquo;Try it yourself&rdquo; tasks, then sees feedback (hint after a first wrong try, answer and why after a
        second). <strong className="text-ink">B</strong> = the same, but before any feedback writes &ldquo;which idea does your choice use, and why does it help here?&rdquo;, then
        ticks which key points it made. Lessons, Learn practices and the pre/post-checks are identical. Scores are % correct on auto-scored items for participants
        who finished; written answers are not scored.
      </p>
      <Balance participants={data.participants} />
      <div className="mt-6 overflow-x-auto rounded-2xl bg-tray">
        <table className="w-full text-left text-[14px]">
          <thead className="border-b border-line text-muted">
            <tr>
              {["Version", "Started", "Finished", "Mean pre", "Mean post", "Gain", "Item 6 (timing)", "Median learn time", "Median B writing time"].map((h) => (
                <th key={h} className="px-4 py-3 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.c} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-semibold">{r.c}</td>
                <td className="px-4 py-3 tabular-nums">{r.started}</td>
                <td className="px-4 py-3 tabular-nums">{r.completed}</td>
                <td className="px-4 py-3 tabular-nums">{r.pre == null ? "—" : `${r.pre}%`}</td>
                <td className="px-4 py-3 tabular-nums">{r.post == null ? "—" : `${r.post}%`}</td>
                <td className="px-4 py-3 tabular-nums">{r.pre == null || r.post == null ? "—" : `${r.post - r.pre > 0 ? "+" : ""}${r.post - r.pre} pts`}</td>
                <td className="px-4 py-3 tabular-nums">{r.transfer == null ? "—" : `${r.transfer}%`}</td>
                <td className="px-4 py-3 tabular-nums">{r.learn == null ? "—" : `${r.learn.toFixed(1)} min`}</td>
                <td className="px-4 py-3 tabular-nums">{r.explainMins == null ? "—" : `${r.explainMins.toFixed(1)} min`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <BySubscore participants={data.participants} />
      <SurveyResults participants={data.participants} events={data.events} />
      <p className="mt-4 text-[13px] text-muted">Session recordings (every click and scroll, replayable) are in PostHog → Session replay, filtered by person = participant ID.</p>
    </div>
  );
}

function ByKC({ events }: { events: Event[] }) {
  const [cond, setCond] = useState<"all" | "A" | "B">("all");
  const rows = useMemo(() => {
    const ans = events.filter((e) => e.event_type === "answer" && (e.phase === "pre" || e.phase === "post") && e.correct !== null && (cond === "all" || e.condition === cond));
    return (Object.keys(KCS) as (keyof typeof KCS)[])
      .map((kc) => {
        const pre = ans.filter((e) => e.kc === kc && e.phase === "pre");
        const post = ans.filter((e) => e.kc === kc && e.phase === "post");
        return {
          kc,
          label: KCS[kc],
          pre: pct(pre.filter((e) => e.correct).length, pre.length),
          post: pct(post.filter((e) => e.correct).length, post.length),
          nPre: pre.length,
          nPost: post.length,
        };
      })
      .filter((r) => r.nPre || r.nPost);
  }, [events, cond]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-1 rounded-full bg-tray p-1 text-[13px]">
          {(["all", "A", "B"] as const).map((c) => (
            <button key={c} onClick={() => setCond(c)} className={`rounded-full px-3 py-1.5 font-medium ${cond === c ? "bg-ink text-white" : "text-muted"}`}>
              {c === "all" ? "Both versions" : `Version ${c}`}
            </button>
          ))}
        </div>
        <div className="flex gap-4 text-[13px] text-muted" aria-label="Legend">
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: PRE }} />Pre-check</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: POST }} />Post-check</span>
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="mt-8 text-[15px] text-muted">No test answers yet.</p>
      ) : (
        <div className="mt-6 grid gap-5">
          {rows.map((r) => (
            <div key={r.kc} className="grid gap-2 sm:grid-cols-[260px_1fr] sm:items-center">
              <div>
                <p className="text-[14px] font-semibold">{r.label}</p>
                <p className="text-[12px] text-muted">n = {r.nPre} pre / {r.nPost} post answers</p>
              </div>
              <div className="grid gap-[2px]">
                {[
                  ["Pre", r.pre, PRE, r.nPre],
                  ["Post", r.post, POST, r.nPost],
                ].map(([l, v, c, n]) => (
                  <div key={l as string} className="flex items-center gap-2" title={`${l}: ${v}% correct (${n} answers)`}>
                    <div className="h-4 flex-1 rounded-r bg-transparent">
                      <div className="h-full rounded-r" style={{ width: `${Math.max(v as number, 0.5)}%`, background: c as string }} />
                    </div>
                    <span className="w-12 text-right text-[12px] tabular-nums text-muted">{v as number}%</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ───────────── By item: each question, A vs B, and what people picked ───────────── */

const TEST_ITEMS = new Map<string, TestItem>([...FORM_A, ...FORM_B].map((it) => [it.id, it]));
type PhaseFilter = "all" | "pre" | "learn" | "post";

/** Turns a saved response into words: option text for test items, readable values otherwise. */
function answerLabel(itemId: string, response: unknown, skipped: boolean): string {
  if (skipped) return "(skipped)";
  if (response == null || response === "") return "(no answer)";
  if (response === "unsure" || (Array.isArray(response) && response.includes("unsure"))) return "(not sure)";
  const it = TEST_ITEMS.get(itemId);
  if (it && it.type !== "text") {
    const text = (id: unknown) => it.options.find((o) => o.id === id)?.text ?? String(id);
    return Array.isArray(response) ? [...response].sort().map(text).join(" + ") || "(none)" : text(response);
  }
  if (Array.isArray(response)) return response.map(String).join(" + ") || "(none)";
  if (typeof response === "object") return JSON.stringify(response);
  return String(response);
}

function isTextItem(itemId: string, es: Event[]) {
  const it = TEST_ITEMS.get(itemId);
  if (it) return it.type === "text";
  return es.every((e) => e.correct === null) && es.some((e) => typeof e.response === "string");
}

interface ItemRow {
  id: string;
  phase: string;
  kc: string;
  text: boolean;
  /** Each participant's first answer (or skip) to this item. */
  first: Event[];
  stat: Record<"A" | "B", { n: number; correct: number; scored: number }>;
  time: string;
  prompt: string | null;
}

function ByItem({ events }: { events: Event[] }) {
  const [phase, setPhase] = useState<PhaseFilter>("all");
  const [open, setOpen] = useState<string | null>(null);

  const rows = useMemo<ItemRow[]>(() => {
    const ans = [...events]
      .filter((e) => (e.event_type === "answer" || e.event_type === "skip") && e.item_id && e.screen !== "survey")
      .sort((a, b) => a.id - b.id);
    const byId = new Map<string, Event[]>();
    for (const e of ans) byId.set(e.item_id!, [...(byId.get(e.item_id!) ?? []), e]);
    return [...byId.entries()]
      .map(([id, es]) => {
        // Practice: each person's FIRST try (before feedback). Pre/post: each person's
        // FINAL answer (after any "Previous question"), which is the scored one.
        const useLast = es[0].phase === "pre" || es[0].phase === "post";
        const ordered = useLast ? [...es].reverse() : es;
        const seen = new Set<string>();
        const first = ordered.filter((e) => (seen.has(e.participant_id) ? false : (seen.add(e.participant_id), true)));
        const stat = { A: { n: 0, correct: 0, scored: 0 }, B: { n: 0, correct: 0, scored: 0 } };
        for (const e of first) {
          const c = e.condition === "A" || e.condition === "B" ? e.condition : null;
          if (!c) continue;
          stat[c].n++;
          if (e.correct !== null) {
            stat[c].scored++;
            if (e.correct) stat[c].correct++;
          }
        }
        return {
          id,
          phase: es[0].phase,
          kc: es[0].kc ? KCS[es[0].kc as keyof typeof KCS] ?? es[0].kc : "—",
          text: isTextItem(id, es),
          first,
          stat,
          time: secs(median(first.map((e) => e.duration_ms ?? 0).filter(Boolean))),
          prompt: TEST_ITEMS.get(id)?.prompt ?? null,
        };
      })
      .sort((a, b) => ["pre", "learn", "post"].indexOf(a.phase) - ["pre", "learn", "post"].indexOf(b.phase) || a.id.localeCompare(b.id, undefined, { numeric: true }));
  }, [events]);

  const shown = rows.filter((r) => phase === "all" || r.phase === phase);
  const rate = (s: { correct: number; scored: number }) => (s.scored ? pct(s.correct, s.scored) : null);

  return (
    <div>
      <p className="max-w-[75ch] text-[15px] text-muted">
        One answer per person per question, split by version: in practice activities their <strong className="text-ink">first try</strong> (before feedback); on
        the pre- and post-check their <strong className="text-ink">final</strong> answer, which is the scored one. <strong className="text-ink">B − A</strong> is the difference in percentage points; with about 25 people per version, one person moves a
        result by about 4 points, so read single items as hints and use the overall scores for conclusions. Click a row to see what people picked.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        {(["all", "pre", "learn", "post"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setPhase(f)}
            className={`rounded-full px-4 py-1.5 text-[14px] font-medium ${phase === f ? "bg-ink text-white" : "border border-line bg-tray hover:border-ink"}`}
          >
            {{ all: "All", pre: "Pre-check", learn: "Practice in the module", post: "Post-check" }[f]}
          </button>
        ))}
      </div>
      <div className="mt-4 overflow-x-auto rounded-2xl bg-tray">
        <table className="w-full text-left text-[14px]">
          <thead className="border-b border-line text-muted">
            <tr>
              {["Item", "Phase", "Knowledge component", "A: people", "A: correct", "B: people", "B: correct", "B − A", "Median time"].map((h) => (
                <th key={h} className="whitespace-nowrap px-4 py-3 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const a = rate(r.stat.A);
              const b = rate(r.stat.B);
              const diff = a != null && b != null ? b - a : null;
              return (
                <Fragment key={r.id}>
                  <tr
                    onClick={() => setOpen(open === r.id ? null : r.id)}
                    className={`cursor-pointer border-b border-line last:border-0 ${open === r.id ? "bg-porcelain" : "hover:bg-porcelain"}`}
                  >
                    <td className="px-4 py-2.5 font-mono text-[13px]">
                      <span className="mr-1.5 inline-block w-3 text-muted">{open === r.id ? "▾" : "▸"}</span>
                      {r.id}
                    </td>
                    <td className="px-4 py-2.5">{r.phase}</td>
                    <td className="px-4 py-2.5">{r.kc}</td>
                    <td className="px-4 py-2.5 tabular-nums">{r.stat.A.n}</td>
                    <td className="px-4 py-2.5 tabular-nums">{r.text ? "open text" : a == null ? "—" : `${a}%`}</td>
                    <td className="px-4 py-2.5 tabular-nums">{r.stat.B.n}</td>
                    <td className="px-4 py-2.5 tabular-nums">{r.text ? "open text" : b == null ? "—" : `${b}%`}</td>
                    <td className={`px-4 py-2.5 tabular-nums ${diff == null ? "" : diff > 0 ? "font-semibold text-ink" : diff < 0 ? "text-red" : ""}`}>
                      {diff == null || r.text ? "—" : `${diff > 0 ? "+" : ""}${diff}`}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">{r.time}</td>
                  </tr>
                  {open === r.id && (
                    <tr className="border-b border-line bg-porcelain">
                      <td colSpan={9} className="px-4 pb-5 pt-1">
                        <AnswerBreakdown row={r} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
            {!shown.length && (
              <tr>
                <td colSpan={9} className="px-4 py-6 text-muted">No answers yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** What people picked for one item, A and B side by side; written answers listed in full. */
function AnswerBreakdown({ row }: { row: ItemRow }) {
  const it = TEST_ITEMS.get(row.id);
  const correctLabel =
    it && it.type !== "text" ? answerLabel(row.id, it.type === "multi" ? it.correct : it.correct, false) : null;

  if (row.text) {
    return (
      <div>
        {row.prompt && <p className="mb-3 max-w-[80ch] text-[14px] text-muted">{row.prompt}</p>}
        <div className="grid gap-4 md:grid-cols-2">
          {(["A", "B"] as const).map((c) => {
            const es = row.first.filter((e) => e.condition === c);
            return (
              <div key={c}>
                <p className="mb-2 text-[13px] font-semibold">Version {c} · {es.length} answers</p>
                <ul className="grid max-h-80 gap-1.5 overflow-y-auto text-[14px]">
                  {es.map((e) => (
                    <li key={e.id} className="rounded-xl bg-tray px-3 py-2">
                      {answerLabel(row.id, e.response, e.event_type === "skip")}
                    </li>
                  ))}
                  {!es.length && <li className="text-muted">None yet</li>}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // count each distinct answer per version
  const counts = new Map<string, { A: number; B: number; correct: boolean | null }>();
  for (const e of row.first) {
    const c = e.condition === "A" || e.condition === "B" ? e.condition : null;
    if (!c) continue;
    const label = answerLabel(row.id, e.response, e.event_type === "skip");
    const cur = counts.get(label) ?? { A: 0, B: 0, correct: e.event_type === "skip" ? false : e.correct };
    cur[c]++;
    counts.set(label, cur);
  }
  // test items: list every option, even ones nobody picked
  if (it && it.type === "choice") for (const o of it.options) if (!counts.has(o.text)) counts.set(o.text, { A: 0, B: 0, correct: o.id === it.correct });
  const list = [...counts.entries()].sort((x, y) => y[1].A + y[1].B - (x[1].A + x[1].B));
  const nA = row.stat.A.n || 1;
  const nB = row.stat.B.n || 1;

  return (
    <div>
      {row.prompt && <p className="mb-1 max-w-[80ch] text-[14px] text-muted">{row.prompt}</p>}
      {correctLabel && (
        <p className="mb-3 text-[13px]">
          Correct answer: <strong>{correctLabel}</strong>
        </p>
      )}
      <table className="w-full max-w-3xl text-left text-[14px]">
        <thead className="text-muted">
          <tr>
            <th className="py-1.5 pr-4 font-medium">Answer</th>
            <th className="py-1.5 pr-4 font-medium">Version A</th>
            <th className="py-1.5 font-medium">Version B</th>
          </tr>
        </thead>
        <tbody>
          {list.slice(0, 12).map(([label, v]) => (
            <tr key={label} className="border-t border-line">
              <td className="py-1.5 pr-4">
                {v.correct ? <span className="mr-1.5 font-semibold text-ink">✓</span> : <span className="mr-1.5 text-muted">·</span>}
                {label}
              </td>
              {(["A", "B"] as const).map((c) => {
                const n = v[c];
                const share = pct(n, c === "A" ? nA : nB);
                return (
                  <td key={c} className="py-1.5 pr-4 align-middle">
                    <div className="flex items-center gap-2">
                      <div className="h-2.5 w-28 overflow-hidden rounded-full bg-line">
                        <div className="h-full rounded-full" style={{ width: `${share}%`, background: c === "A" ? PRE : POST }} />
                      </div>
                      <span className="whitespace-nowrap tabular-nums">
                        {n} ({share}%)
                      </span>
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {list.length > 12 && <p className="mt-2 text-[13px] text-muted">{list.length - 12} less common answers not shown; all are in events.csv.</p>}
    </div>
  );
}

/* ───────────── Answer sheets: every pre/post question for every participant ───────────── */

type Cell = { status: "correct" | "wrong" | "unsure" | "skipped" | "text" | "missing"; answer: string; changed: boolean; first: string; firstCorrect: boolean | null };

/**
 * One participant's answer sheet for a test. Uses the copy saved with the participant
 * when the test was finished; falls back to the per-question events (first answer to
 * each question) if that copy is missing, e.g. someone who stopped halfway.
 */
function sheetFor(p: Participant, which: "pre" | "post", events: Event[]): Map<string, Cell> {
  const out = new Map<string, Cell>();
  const saved = which === "pre" ? p.pre_answers : p.post_answers;
  const entries: SheetEntry[] = saved?.length
    ? saved
    : events
        .filter((e) => e.participant_id === p.id && e.phase === which && (e.event_type === "answer" || e.event_type === "skip") && e.item_id)
        .sort((a, b) => a.id - b.id)
        // fallback from events: the LAST answer to each question is the scored one
        .filter((e, i, arr) => arr.findLastIndex((x) => x.item_id === e.item_id) === i)
        .map((e) => ({ id: e.item_id!, answer: e.response, correct: e.correct, skipped: e.event_type === "skip" }));
  for (const a of entries) {
    const skipped = Boolean(a.skipped);
    const unsure = a.answer === "unsure" || (Array.isArray(a.answer) && a.answer.includes("unsure"));
    const status: Cell["status"] = skipped ? "skipped" : a.correct === null ? "text" : a.correct ? "correct" : unsure ? "unsure" : "wrong";
    const changed = Boolean(a.changed);
    out.set(a.id, {
      status,
      answer: answerLabel(a.id, a.answer, skipped),
      changed,
      first: changed ? answerLabel(a.id, a.first_answer, false) : "",
      firstCorrect: changed ? (a.first_correct ?? null) : null,
    });
  }
  return out;
}

const MARK: Record<Cell["status"], string> = { correct: "✓", wrong: "✗", unsure: "?", skipped: "–", text: "✎", missing: "" };
// "Not sure" scores 0 like a wrong answer; the export adds an <item>_unsure column to tell them apart.
const CSV_VALUE: Record<Cell["status"], string> = { correct: "1", wrong: "0", unsure: "0", skipped: "skip", text: "text", missing: "" };

function Sheets({ data }: { data: { participants: Participant[]; events: Event[] } }) {
  const people = useMemo(
    () =>
      [...data.participants]
        .sort((a, b) => a.condition.localeCompare(b.condition) || a.created_at.localeCompare(b.created_at))
        .map((p) => ({ p, pre: sheetFor(p, "pre", data.events), post: sheetFor(p, "post", data.events) })),
    [data],
  );
  const cell = (m: Map<string, Cell>, id: string): Cell => m.get(id) ?? { status: "missing", answer: "", changed: false, first: "", firstCorrect: null };

  function exportCSV() {
    const rows = people.map(({ p, pre, post }) => {
      const r: Record<string, unknown> = {
        participant_id: p.id,
        version: p.condition,
        background: p.background,
        education: p.education,
        finished: p.post_completed_at ? "yes" : "no",
        pre_correct: p.pre_correct,
        pre_total: p.pre_total,
        post_correct: p.post_correct,
        post_total: p.post_total,
      };
      for (const [form, m] of [[FORM_A, pre], [FORM_B, post]] as const)
        for (const it of form) {
          const c = cell(m, it.id);
          r[it.id] = CSV_VALUE[c.status];
          r[`${it.id}_answer`] = c.answer;
          r[`${it.id}_changed`] = c.status === "missing" ? "" : c.changed ? "1" : "0";
          r[`${it.id}_unsure`] = c.status === "missing" || c.status === "text" ? "" : c.status === "unsure" ? "1" : "0";
          r[`${it.id}_first_answer`] = c.changed ? c.first : "";
        }
      // survey after the post-check: 1–5 per question, plus the optional feedback
      const sv = data.events.filter((e) => e.participant_id === p.id && e.screen === "survey" && e.event_type === "answer").sort((a, b) => a.id - b.id);
      for (const q of [...SURVEY.map((x) => x.id), SURVEY_FEEDBACK_ID]) {
        const e = sv.filter((x) => x.item_id === q).pop();
        r[`survey_${q}`] = e ? String(e.response ?? "") : "";
      }
      return r;
    });
    download("answer_sheets.csv", toCSV(rows));
  }

  // per-question % correct, by version (skips count as not correct; open text excluded)
  const rate = (which: "pre" | "post", id: string, c: "A" | "B") => {
    const cs = people.filter((x) => x.p.condition === c).map((x) => cell(which === "pre" ? x.pre : x.post, id)).filter((x) => x.status !== "missing" && x.status !== "text");
    return cs.length ? `${pct(cs.filter((x) => x.status === "correct").length, cs.length)}%` : "—";
  };

  const head = (form: TestItem[]) =>
    form.map((it) => (
      <th key={it.id} title={it.prompt} className="px-1.5 py-2 text-center font-mono text-[12px] font-medium">
        {it.id}
      </th>
    ));

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <p className="max-w-[75ch] text-[15px] text-muted">
          Every pre-check (form A) and post-check (form B) question for every participant. <strong className="text-ink">✓</strong> correct ·{" "}
          <strong className="text-ink">✗</strong> wrong · <strong className="text-ink">–</strong> skipped · <strong className="text-ink">✎</strong> written answer
          (scored by the team) · blank = not reached · <strong className="text-ink">↺</strong> answer changed after going back (the final answer is scored).
          Hover a mark to see the answer. The CSV has 1 / 0 for each question, the answer text, and whether and from what it was changed, plus the survey (survey_S1–S6 as 1–5, survey_S7 feedback).
        </p>
        <button onClick={exportCSV} className="rounded-full bg-ink px-4 py-2 text-[14px] font-semibold text-white">
          Download answer_sheets.csv
        </button>
      </div>
      <RevisionSummary people={people} />
      <div className="mt-5 overflow-x-auto rounded-2xl bg-tray">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-line text-muted">
            <tr>
              <th className="px-3 py-2 font-medium" colSpan={2} />
              <th className="border-l border-line px-2 py-2 text-center font-semibold text-ink" colSpan={FORM_A.length + 1}>
                Pre-check
              </th>
              <th className="border-l border-line px-2 py-2 text-center font-semibold text-ink" colSpan={FORM_B.length + 1}>
                Post-check
              </th>
            </tr>
            <tr>
              <th className="px-3 py-2 font-medium">Participant</th>
              <th className="px-3 py-2 font-medium">Ver.</th>
              {head(FORM_A)}
              <th className="px-2 py-2 font-medium">Score</th>
              {head(FORM_B)}
              <th className="px-2 py-2 font-medium">Score</th>
            </tr>
          </thead>
          <tbody>
            {people.map(({ p, pre, post }) => (
              <tr key={p.id} className="border-b border-line last:border-0">
                <td className="px-3 py-1.5 font-mono text-[12px]" title={p.id}>
                  {p.id.slice(0, 8)}
                </td>
                <td className="px-3 py-1.5 font-semibold">{p.condition}</td>
                {[[FORM_A, pre, p.pre_correct, p.pre_total], [FORM_B, post, p.post_correct, p.post_total]].map(([form, m, c, t], k) => (
                  <Fragment key={k}>
                    {(form as TestItem[]).map((it, j) => {
                      const x = cell(m as Map<string, Cell>, it.id);
                      return (
                        <td
                          key={it.id}
                          title={x.changed ? `${x.answer} (changed from: ${x.first})` : x.answer || "not reached"}
                          className={`px-1.5 py-1.5 text-center ${j === 0 ? "border-l border-line" : ""} ${x.status === "correct" ? "font-semibold text-ink" : x.status === "wrong" ? "text-red" : "text-muted"}`}
                        >
                          {MARK[x.status]}
                          {x.changed && <sup className="ml-0.5 text-[10px] text-muted">↺</sup>}
                        </td>
                      );
                    })}
                    <td className="px-2 py-1.5 tabular-nums">{t ? `${c}/${t}` : "—"}</td>
                  </Fragment>
                ))}
              </tr>
            ))}
            {(["A", "B"] as const).map((c) => (
              <tr key={c} className="border-t-2 border-line bg-porcelain text-[12px]">
                <td className="px-3 py-1.5 font-medium text-muted">% correct</td>
                <td className="px-3 py-1.5 font-semibold">{c}</td>
                {FORM_A.map((it, j) => (
                  <td key={it.id} className={`px-1 py-1.5 text-center tabular-nums ${j === 0 ? "border-l border-line" : ""}`}>
                    {it.type === "text" ? "✎" : rate("pre", it.id, c)}
                  </td>
                ))}
                <td />
                {FORM_B.map((it, j) => (
                  <td key={it.id} className={`px-1 py-1.5 text-center tabular-nums ${j === 0 ? "border-l border-line" : ""}`}>
                    {it.type === "text" ? "✎" : rate("post", it.id, c)}
                  </td>
                ))}
                <td />
              </tr>
            ))}
            {!people.length && (
              <tr>
                <td colSpan={FORM_A.length + FORM_B.length + 4} className="px-4 py-6 text-muted">
                  No participants yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** How often answers were changed with "Previous question", by version and test. */
function RevisionSummary({ people }: { people: { p: Participant; pre: Map<string, Cell>; post: Map<string, Cell> }[] }) {
  const stat = (c: "A" | "B", which: "pre" | "post") => {
    const cells = people.filter((x) => x.p.condition === c).flatMap((x) => [...(which === "pre" ? x.pre : x.post).values()]);
    const changed = cells.filter((x) => x.changed);
    return {
      changed: changed.length,
      total: cells.length,
      toRight: changed.filter((x) => x.firstCorrect === false && x.status === "correct").length,
      toWrong: changed.filter((x) => x.firstCorrect === true && x.status === "wrong").length,
    };
  };
  return (
    <div className="mt-5 grid gap-2 rounded-2xl border border-line p-4 text-[14px] sm:grid-cols-2">
      {(["pre", "post"] as const).map((w) => (
        <div key={w}>
          <p className="font-semibold">{w === "pre" ? "Pre-check" : "Post-check"}: answers changed after going back</p>
          {(["A", "B"] as const).map((c) => {
            const x = stat(c, w);
            return (
              <p key={c} className="text-muted">
                {c}: {x.changed} of {x.total} ({pct(x.changed, x.total)}%) · wrong→right {x.toRight} · right→wrong {x.toWrong}
              </p>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function People({
  data,
  selected,
  setSelected,
}: {
  data: { participants: Participant[]; events: Event[] };
  selected: string | null;
  setSelected: (id: string | null) => void;
}) {
  const timeline = useMemo(() => (selected ? data.events.filter((e) => e.participant_id === selected) : []), [data, selected]);
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <div className="overflow-x-auto rounded-2xl bg-tray">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-line text-muted">
            <tr>
              {["Started", "Condition", "Background", "Level", "Pre", "Post", "Learn time"].map((h) => (
                <th key={h} className="px-3 py-3 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...data.participants].reverse().map((p) => (
              <tr
                key={p.id}
                onClick={() => setSelected(p.id)}
                className={`cursor-pointer border-b border-line last:border-0 ${selected === p.id ? "bg-porcelain" : "hover:bg-porcelain"}`}
              >
                <td className="px-3 py-2.5 whitespace-nowrap">{new Date(p.created_at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</td>
                <td className="px-3 py-2.5">{p.condition}</td>
                <td className="px-3 py-2.5">{p.background ?? "—"}</td>
                <td className="px-3 py-2.5">{p.education ?? "—"}</td>
                <td className="px-3 py-2.5 tabular-nums">{p.pre_total ? `${p.pre_correct}/${p.pre_total}` : "—"}</td>
                <td className="px-3 py-2.5 tabular-nums">{p.post_total ? `${p.post_correct}/${p.post_total}` : "—"}</td>
                <td className="px-3 py-2.5 tabular-nums">{minutes(p.pre_completed_at, p.learn_completed_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="rounded-2xl bg-tray p-4">
        {!selected ? (
          <p className="text-[14px] text-muted">Select a participant to see every click, answer, and time on screen.</p>
        ) : (
          <>
            <p className="font-mono text-[12px] text-muted">{selected}</p>
            <ol className="mt-3 max-h-[70vh] overflow-y-auto text-[13px]">
              {timeline.map((e) => (
                <li key={e.id} className="grid grid-cols-[70px_80px_1fr_70px] gap-2 border-b border-line py-2 last:border-0">
                  <span className="tabular-nums text-muted">{new Date(e.client_ts ?? e.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
                  <span className="text-muted">{e.event_type}</span>
                  <span className="min-w-0 break-words">
                    <span className="font-medium">{e.item_id ?? e.screen}</span>
                    {e.response != null && <span className="text-muted"> · {typeof e.response === "string" ? e.response : JSON.stringify(e.response)}</span>}
                    {e.correct != null && <span className={e.correct ? "text-ok" : "text-wrong"}> · {e.correct ? "correct" : "wrong"}</span>}
                  </span>
                  <span className="text-right tabular-nums text-muted">{e.duration_ms ? secs(e.duration_ms) : ""}</span>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Group balance as the assignment sees it: finishers, people still working (started
 * within the last ACTIVE_WINDOW_MIN minutes), and dropouts, whose places are refilled.
 */
function Balance({ participants }: { participants: Participant[] }) {
  const since = Date.now() - ACTIVE_WINDOW_MIN * 60_000;
  const stat = (c: "A" | "B") => {
    const ps = participants.filter((p) => p.condition === c);
    const finished = ps.filter((p) => p.post_completed_at).length;
    const active = ps.filter((p) => !p.post_completed_at && new Date(p.created_at).getTime() >= since).length;
    return { finished, active, dropped: ps.length - finished - active };
  };
  const a = stat("A");
  const b = stat("B");
  const gap = Math.abs(a.finished - b.finished);
  const T = TARGET_PER_GROUP;
  const done = a.finished >= T && b.finished >= T;
  const full = a.finished + a.active >= T && b.finished + b.active >= T;
  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-2 rounded-2xl border border-line p-5 text-[15px]">
      <p className="font-semibold">
        Finished: A {a.finished}/{T} · B {b.finished}/{T}
      </p>
      <p className="text-muted">
        Still working: A {a.active} · B {b.active}
      </p>
      <p className="text-muted">
        Dropped out (place refilled): A {a.dropped} · B {b.dropped}
      </p>
      <p className={done ? "font-semibold text-ink" : "text-muted"}>
        {done
          ? `Target reached (${T} per version). New people are still accepted and kept balanced.`
          : full
            ? "Enough people are working to reach the target. Anyone who drops out stops counting after " + ACTIVE_WINDOW_MIN + " min, and the next learner refills that group."
            : gap === 0
              ? "Balanced so far. Keep sharing the link."
              : `Off by ${gap}; the next learners go to the smaller group.`}
      </p>
    </div>
  );
}

/* ───────────── Post-check survey: mean per question, A vs B, and written feedback ───────────── */

function SurveyResults({ participants, events }: { participants: Participant[]; events: Event[] }) {
  const cond = new Map(participants.map((p) => [p.id, p.condition]));
  // each person's last answer to each survey question
  const last = new Map<string, Event>();
  for (const e of [...events].filter((e) => e.screen === "survey" && e.event_type === "answer" && e.item_id).sort((a, b) => a.id - b.id)) last.set(`${e.participant_id}|${e.item_id}`, e);
  const ans = [...last.values()];
  const people = new Set(ans.map((e) => e.participant_id));
  const stat = (id: string, c: "A" | "B") => {
    const xs = ans.filter((e) => e.item_id === id && cond.get(e.participant_id) === c).map((e) => Number(e.response)).filter((n) => n >= 1 && n <= 5);
    return { n: xs.length, mean: xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null, dist: [1, 2, 3, 4, 5].map((v) => xs.filter((x) => x === v).length) };
  };
  const notes = ans.filter((e) => e.item_id === SURVEY_FEEDBACK_ID && typeof e.response === "string" && (e.response as string).trim());
  return (
    <div className="mt-8">
      <h3 className="text-[17px] font-semibold">Survey after the post-check</h3>
      <p className="mt-1 text-[13.5px] text-muted">
        {people.size} people answered. Q1 is mental effort (1 very low – 5 very high); Q2–Q6 are agreement (1 strongly disagree – 5 strongly agree). Bars show how many picked 1…5.
      </p>
      <div className="mt-3 overflow-x-auto rounded-2xl bg-tray">
        <table className="w-full text-left text-[14px]">
          <thead className="border-b border-line text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Question</th>
              <th className="px-4 py-3 font-medium">A mean</th>
              <th className="px-4 py-3 font-medium">B mean</th>
              <th className="px-4 py-3 font-medium">A 1…5</th>
              <th className="px-4 py-3 font-medium">B 1…5</th>
            </tr>
          </thead>
          <tbody>
            {SURVEY.map((q, i) => {
              const a = stat(q.id, "A");
              const b = stat(q.id, "B");
              return (
                <tr key={q.id} className="border-b border-line last:border-0 align-top">
                  <td className="max-w-[340px] px-4 py-3">
                    <span className="text-muted">{i + 1}.</span> {q.text}
                    <span className="block text-[12px] text-muted">{SCALES[q.scale][0]} … {SCALES[q.scale][4]}</span>
                  </td>
                  {[a, b].map((x, k) => (
                    <td key={k} className="px-4 py-3 tabular-nums">{x.mean == null ? "—" : `${x.mean.toFixed(2)} (n=${x.n})`}</td>
                  ))}
                  {[a, b].map((x, k) => (
                    <td key={`d${k}`} className="px-4 py-3">
                      <div className="flex h-8 items-end gap-0.5" title={x.dist.map((d, j) => `${j + 1}: ${d}`).join(" · ")}>
                        {x.dist.map((d, j) => (
                          <span key={j} className="w-3 rounded-t bg-ink/70" style={{ height: `${x.n ? Math.max(2, (d / x.n) * 32) : 2}px`, opacity: d ? 1 : 0.2 }} />
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <details className="mt-3 rounded-2xl border border-line p-4">
        <summary className="cursor-pointer text-[14.5px] font-semibold">Written feedback ({notes.length})</summary>
        <ul className="mt-3 grid gap-2">
          {notes.map((e) => (
            <li key={e.id} className="rounded-xl bg-tray px-3.5 py-2.5 text-[14px] leading-relaxed">
              <span className="mr-2 rounded-full bg-cream-2 px-2 py-0.5 text-[12px] font-semibold">{cond.get(e.participant_id) ?? "?"}</span>
              {String(e.response)}
            </li>
          ))}
          {!notes.length && <li className="text-[14px] text-muted">None yet.</li>}
        </ul>
      </details>
    </div>
  );
}

/* ───────────── Subscores: factual (items 2, 3, 8) vs applied (1, 4–7, 10), pre vs post ───────────── */

function BySubscore({ participants }: { participants: Participant[] }) {
  const done = participants.filter((p) => p.post_completed_at);
  const score = (sheet: SheetEntry[] | null, kind: "factual" | "applied") => {
    const xs = (sheet ?? []).filter((a) => kindOf(a.id) === kind && a.correct !== null);
    return xs.length ? (xs.filter((a) => a.correct).length / xs.length) * 100 : null;
  };
  const mean = (xs: (number | null)[]) => {
    const v = xs.filter((x): x is number => x != null);
    return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null;
  };
  const rows = (["A", "B"] as const).flatMap((c) =>
    (["applied", "factual"] as const).map((k) => {
      const ps = done.filter((p) => p.condition === c);
      const pre = mean(ps.map((p) => score(p.pre_answers, k)));
      const post = mean(ps.map((p) => score(p.post_answers, k)));
      return { c, k, n: ps.length, pre, post };
    }),
  );
  return (
    <div className="mt-8">
      <h3 className="text-[17px] font-semibold">Scores by item type</h3>
      <p className="mt-1 text-[13.5px] text-muted">
        Applied = items 1, 4, 5, 6, 7, 10 (six items). Factual = items 2, 3, 8 (three items). The written item 9 is scored separately (0–2). Self-explanation in
        version B is expected to matter most for the applied items.
      </p>
      <div className="mt-3 overflow-x-auto rounded-2xl bg-tray">
        <table className="w-full text-left text-[14px]">
          <thead className="border-b border-line text-muted">
            <tr>
              {["Version", "Items", "Finished", "Mean pre", "Mean post", "Gain"].map((h) => (
                <th key={h} className="px-4 py-3 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.c + r.k} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-semibold">{r.c}</td>
                <td className="px-4 py-3 capitalize">{r.k}</td>
                <td className="px-4 py-3 tabular-nums">{r.n}</td>
                <td className="px-4 py-3 tabular-nums">{r.pre == null ? "—" : `${r.pre}%`}</td>
                <td className="px-4 py-3 tabular-nums">{r.post == null ? "—" : `${r.post}%`}</td>
                <td className="px-4 py-3 tabular-nums">{r.pre == null || r.post == null ? "—" : `${r.post - r.pre > 0 ? "+" : ""}${r.post - r.pre} pts`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
