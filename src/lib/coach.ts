"use client";

/**
 * Tiny event bus for the course guide (Coach). Anything can ask the guide to
 * speak; the guide also listens to tracked learning events so activities don't
 * need to know it exists. The guide never reveals answers and says the same
 * thing in both study versions.
 */
export type Mood = "neutral" | "happy" | "think" | "encourage" | "wow";
export interface CoachLine {
  /** CSS selector of an element the guide should go to and point at (e.g. [data-coach="why"]). */
  target?: string;
  text: string;
  mood?: Mood;
  /** Bo waves while saying it (greetings). */
  wave?: boolean;
  /** Stable id of a pre-recorded line (public/voice/<id>.mp3). Falls back to text lookup. */
  id?: string;
  /** A gesture Bo makes while saying it. */
  gesture?: Gesture;
}
export type Gesture = "wave" | "point" | "cheer" | "nod" | "think" | "shrug" | "write" | "peek";

const EVT = "nm-coach";
export const TRACK_EVT = "nm-track";

export function coachSay(line: CoachLine) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<CoachLine>(EVT, { detail: line }));
}

export function onCoach(fn: (l: CoachLine) => void) {
  const h = (e: Event) => fn((e as CustomEvent<CoachLine>).detail);
  window.addEventListener(EVT, h);
  return () => window.removeEventListener(EVT, h);
}
