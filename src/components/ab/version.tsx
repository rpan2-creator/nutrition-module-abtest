"use client";

import { useEffect, useState } from "react";
import { Condition, getSession, isPreview } from "@/lib/session";

/** How each study version is named and described everywhere on the site. */
export const VERSIONS: Record<Condition, { name: string; tag: string; short: string; long: string; bg: string; fg: string }> = {
  A: {
    name: "Version A",
    tag: "Answer, then read why",
    short: "At every task, you lock in your answer and then read why it works.",
    long: "Same lessons, practice and feedback. At each of the 7 tasks you lock in your answer and see feedback; if it isn't right yet, you fix it and try again, then read “Why it works”.",
    bg: "#24160f",
    fg: "#f8f1e4",
  },
  B: {
    name: "Version B",
    tag: "Explain first, then compare",
    short: "At every task, you write why you chose your answer before seeing any feedback.",
    long: "Same lessons, practice and feedback. At each of the 7 tasks you lock in your answer and write one sentence on why before any feedback appears. Then you see the same feedback as Version A, fix the answer if it isn't right yet, and tick which key points your sentence made.",
    bg: "#c8402a",
    fg: "#f8f1e4",
  },
};

/**
 * True only for the team's preview mode (?preview=1). Participants never see
 * version names, so they don't know which condition they are in.
 */
export function usePreview(): boolean {
  const [p, setP] = useState(false);
  useEffect(() => setP(isPreview()), []);
  return p;
}

export function useVersion(): Condition | null {
  const [v, setV] = useState<Condition | null>(null);
  useEffect(() => {
    const read = () => {
      const s = getSession();
      setV(s?.condition === "A" || s?.condition === "B" ? s.condition : null);
    };
    read();
    window.addEventListener("nm-session", read);
    return () => window.removeEventListener("nm-session", read);
  }, []);
  return v;
}

/** A small pill naming the version. Shown in preview mode only. */
export function VersionPill({ v, className = "" }: { v: Condition; className?: string }) {
  const preview = usePreview();
  if (!preview) return null;
  const info = VERSIONS[v];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${className}`}
      style={{ background: info.bg, color: info.fg }}
    >
      {info.name}
      <span className="font-normal opacity-80">· {info.tag}</span>
    </span>
  );
}

/** The strip under the site header naming the version. Shown in preview mode only. */
export function VersionBar() {
  const v = useVersion();
  const preview = usePreview();
  if (!v || !preview) return null;
  const info = VERSIONS[v];
  return (
    <div style={{ background: info.bg, color: info.fg }}>
      <div className="mx-auto flex h-7 max-w-6xl items-center gap-3 overflow-hidden whitespace-nowrap px-5 text-[12.5px]">
        <strong className="shrink-0 font-semibold">
          {info.name} · {info.tag}
        </strong>
        <span className="truncate opacity-80">{info.short}</span>
      </div>
    </div>
  );
}
