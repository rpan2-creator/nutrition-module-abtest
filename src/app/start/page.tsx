"use client";

import { Bowl } from "@/components/BoArt";

import { motion } from "framer-motion";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FlowHeader, Button } from "@/components/Shell";
import { Condition, forcedVersion, getSession, isPreview, newSession, PHASE_PATH, saveSession, STUDY } from "@/lib/session";
import { identifyParticipant, posthogConfigured, startAnalytics } from "@/lib/posthog";
import { STUDY_INFO } from "@/content/study";
import { VERSIONS, VersionPill } from "@/components/ab/version";
import { track } from "@/lib/track";

const BACKGROUNDS = [
  { id: "none", label: "Not much — I haven't really studied nutrition" },
  { id: "informal", label: "Some, from social media, fitness, or my own reading" },
  { id: "course", label: "I've taken a nutrition or health course" },
  { id: "professional", label: "I work or train in nutrition or health" },
];

const EDUCATION = [
  { id: "undergrad", label: "Undergraduate student" },
  { id: "masters", label: "Master's student" },
  { id: "phd", label: "PhD student" },
  { id: "other", label: "Not currently a student, or other" },
];

export default function StartPage() {
  const router = useRouter();
  const [agree, setAgree] = useState<"yes" | "no" | null>(null);
  const consent = agree === "yes";
  const [education, setEducation] = useState<string | null>(null);
  const [background, setBackground] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resume, setResume] = useState<string | null>(null);
  const [assigned, setAssigned] = useState<Condition | null>(null);
  const [forced, setForced] = useState<Condition | null>(null);
  const [full, setFull] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setForced(forcedVersion()); // remembers ?v=A or ?v=B from the link, if a tester used one
    const s = getSession();
    if (s && s.phase !== "start") {
      setResume(PHASE_PATH[s.phase]);
      setFinished(s.phase === "done");
    }
  }, []);

  // One run per device: a participant who already started can only continue, never
  // start over, so nobody is randomised twice or sees both versions. (Team previews can.)
  const locked = !!resume && !isPreview();

  async function begin() {
    setBusy(true);
    // Random assignment happens here, after consent and before the pre-check.
    const preview = isPreview();
    let condition: Condition | null = forcedVersion(); // preview mode only
    let method = condition ? "forced_in_preview" : "coin";
    if (!condition) {
      try {
        const r = await fetch("/api/assign", { cache: "no-store" }).then((x) => x.json());
        // Both groups have enough participants: don't start a new session (team previews still can).
        if (r.full && !preview) {
          setFull(true);
          setBusy(false);
          window.scrollTo({ top: 0 });
          return;
        }
        if (r.condition === "A" || r.condition === "B") {
          condition = r.condition;
          method = r.method;
        }
      } catch {}
    }
    const s = newSession(condition ?? undefined);
    s.phase = "pre";
    try {
      localStorage.removeItem("nm-learn-pos");
      localStorage.removeItem("nm-progress-pre");
      localStorage.removeItem("nm-progress-post");
      localStorage.removeItem("nm-learn-progress");
    } catch {}
    saveSession(s);
    startAnalytics(); // session recording starts only after consent
    identifyParticipant(s.id, { condition: s.condition, order: s.order, background, education });
    // Save the participant (tries up to 3 times, so a network blip doesn't lose them).
    // Team previews are saved with background "preview" so they never count toward the study or the balance.
    const body = JSON.stringify({ id: s.id, condition: s.condition, order: s.order, background: preview ? "preview" : background, education, consent });
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const r = await fetch("/api/participant", { method: "POST", headers: { "Content-Type": "application/json" }, body });
        if (r.ok) break;
      } catch {
        /* try again */
      }
      await new Promise((res) => setTimeout(res, 700 * (attempt + 1)));
    }
    track({ phase: "start", screen: "start", event_type: "phase_complete", response: { background, education }, meta: { study: STUDY, assignment: method } });
    // Participants go straight to the pre-check without being told their version.
    if (!preview) {
      router.push("/pre");
      return;
    }
    setAssigned(s.condition);
    setBusy(false);
    window.scrollTo({ top: 0 });
  }

  if (full) {
    return (
      <>
        <FlowHeader phase="start" />
        <main className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
          <h1 className="font-display text-[clamp(34px,5vw,56px)] font-bold leading-[0.95]">Thank you for your interest</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-muted">
            The study has all the participants it needs right now, so we can&rsquo;t start a new session. If the person who sent you the link asked you to
            take part, please let them know.
          </p>
        </main>
      </>
    );
  }

  // Team preview only: show which version was assigned.
  if (assigned) {
    const info = VERSIONS[assigned];
    const other = VERSIONS[assigned === "A" ? "B" : "A"];
    return (
      <>
        <FlowHeader phase="start" />
        <main className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
          <p className="text-[15px] text-muted">You have been assigned to</p>
          <div className="mt-3 rounded-[28px] p-7 sm:p-9" style={{ background: info.bg, color: info.fg }}>
            <p className="font-display text-[clamp(52px,9vw,88px)] font-extrabold leading-[0.9]">{info.name}</p>
            <p className="mt-2 text-[20px] font-semibold">{info.tag}</p>
            <p className="mt-4 max-w-[52ch] text-[16px] leading-relaxed opacity-85">{info.long}</p>
          </div>
          <div className="mt-6 grid gap-3 text-[15px] leading-relaxed sm:grid-cols-2">
            <div className="rounded-2xl bg-tray p-5">
              <p className="font-semibold">The same in both versions</p>
              <p className="mt-1 text-muted">Lessons, pictures, practice tasks, feedback, and the pre-check and post-check.</p>
            </div>
            <div className="rounded-2xl bg-tray p-5">
              <p className="font-semibold">The other version</p>
              <p className="mt-1 text-muted">
                {other.name}: {other.short}
              </p>
            </div>
          </div>
          <div className="mt-8">
            <Button onClick={() => router.push("/pre")}>Start the pre-check</Button>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <FlowHeader phase="start" />
      <main className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
        <h1 className="font-display text-[clamp(34px,5vw,56px)] font-bold leading-[0.95]">{STUDY_INFO.title}</h1>

        {/* the guide says hello, and the 40 minutes at a glance */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mt-6 flex items-center gap-4 rounded-[24px] bg-cream-2 p-4 sm:p-5"
        >
          <div className="h-16 w-16 shrink-0 sm:h-20 sm:w-20">
            <Bowl mood="happy" />
          </div>
          <p className="text-[15.5px] leading-snug">
            <span className="font-semibold">Hi, I&rsquo;m Bo.</span> I&rsquo;ll point things out and talk you through the lessons. Turn your sound on if you can; you can mute me any time. First, please read the study details below.
          </p>
        </motion.div>
        <ol className="mt-4 grid grid-cols-3 gap-2 text-center text-[13.5px]" aria-label="How the 40 minutes go">
          {[
            ["Pre-check", "about 5 min"],
            ["Five big ideas", "about 25–30 min"],
            ["Post-check", "about 5 min"],
          ].map(([t, m], k) => (
            <motion.li
              key={t}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + k * 0.1 }}
              className="rounded-2xl border border-line bg-tray px-2 py-3"
            >
              <span className="mx-auto mb-1 grid h-6 w-6 place-items-center rounded-full bg-ink text-[12px] font-semibold text-porcelain">{k + 1}</span>
              <span className="block font-semibold">{t}</span>
              <span className="block text-muted">{m}</span>
            </motion.li>
          ))}
        </ol>

        <div className="mt-6 grid gap-4 rounded-[24px] bg-tray p-6 text-[15.5px] leading-relaxed">
          <p>
            <strong>Researchers:</strong> {STUDY_INFO.researchers}
            <br />
            <strong>Course:</strong> {STUDY_INFO.course}
            <br />
            <strong>Instructor:</strong> {STUDY_INFO.instructor}
          </p>
          <p>{STUDY_INFO.purpose}</p>
          <p>
            <strong>What you will do:</strong> {STUDY_INFO.whatYouDo}
          </p>
          <p>
            <strong>Risks:</strong> {STUDY_INFO.risks}
            <br />
            <strong>Privacy:</strong> {STUDY_INFO.privacy}
            {posthogConfigured && <> {STUDY_INFO.recording}</>}
            <br />
            <strong>Voluntary:</strong> {STUDY_INFO.voluntary}
            <br />
            <strong>Questions:</strong> Contact {STUDY_INFO.contact}.
          </p>
          <p className="font-semibold">{STUDY_INFO.device}</p>
        </div>

        {resume && (
          <div className="mt-8 rounded-2xl border-2 border-ink bg-tray p-5">
            <p className="text-[16px] font-semibold">
              {finished ? "You have already completed this study on this device. Thank you!" : "You already started this study on this device."}
            </p>
            {!finished && <p className="mt-1 text-[14.5px] text-muted">Please continue where you left off. Each person takes part once.</p>}
            <div className="mt-3">
              <Button onClick={() => router.push(resume)}>{finished ? "See your results" : "Continue where I left off"}</Button>
            </div>
          </div>
        )}

        {forced && (
          <p className="mt-6 flex flex-wrap items-center gap-2 text-[15px]">
            This link starts <VersionPill v={forced} />
          </p>
        )}

        {!locked && (
          <>
        <Choice legend="How much do you know about nutrition?" name="background" options={BACKGROUNDS} value={background} onChange={setBackground} />

        <Choice legend="What is your current level of study?" name="education" options={EDUCATION} value={education} onChange={setEducation} />

        <Choice
          legend="Do you agree to take part?"
          name="agree"
          options={[
            { id: "yes", label: "Yes, I am 18 or older and agree to take part" },
            { id: "no", label: "No, I do not agree" },
          ]}
          value={agree}
          onChange={(v) => setAgree(v as "yes" | "no")}
        />

        {agree === "no" ? (
          <p className="mt-8 rounded-2xl bg-tray p-5 text-[16px] leading-relaxed">
            Thank you for your time. Nothing has been recorded, and you can close this window now.
          </p>
        ) : (
        <div className="mt-8">
          <Button onClick={begin} disabled={!consent || !background || !education || busy}>
            {busy ? "Starting…" : "Start the pre-check"}
          </Button>
        </div>
        )}
          </>
        )}
      </main>
    </>
  );
}

function Choice({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: { id: string; label: string }[];
  value: string | null;
  onChange: (id: string) => void;
}) {
  return (
    <fieldset className="mt-10">
      <legend className="text-[18px] font-semibold">{legend}</legend>
      <div className="mt-4 grid gap-2">
        {options.map((o) => (
          <label
            key={o.id}
            className={`flex cursor-pointer items-center gap-3 rounded-2xl border bg-tray px-4 py-3.5 text-[15px] transition-colors ${
              value === o.id ? "border-ink shadow-[0_4px_14px_-10px_rgba(17,0,0,0.6)]" : "border-line hover:border-muted"
            }`}
          >
            <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} className="sr-only" />
            <span className={`mark round ${value === o.id ? "on" : ""}`} aria-hidden />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
