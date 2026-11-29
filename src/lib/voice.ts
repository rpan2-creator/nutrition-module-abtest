"use client";

/**
 * Bo's voice, using the browser's built-in speech (Web Speech API).
 * Modality principle: spoken words plus a short on-screen line. The learner can
 * mute; the choice is remembered. Nothing is sent anywhere — speech is
 * generated on the device. Identical in both study versions.
 */

const KEY = "nm-voice-muted";
let cached: SpeechSynthesisVoice | null | undefined;
const listeners = new Set<(muted: boolean) => void>();

export function voiceSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

export function isMuted() {
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setMuted(m: boolean) {
  try {
    localStorage.setItem(KEY, m ? "1" : "0");
  } catch {
    /* private mode */
  }
  if (m) stopSpeaking();
  listeners.forEach((f) => f(m));
}

export function onMuteChange(f: (muted: boolean) => void) {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
}

function pickVoice(): SpeechSynthesisVoice | null {
  if (cached !== undefined && cached !== null) return cached;
  const all = window.speechSynthesis.getVoices();
  if (!all.length) return null;
  const en = all.filter((v) => /^en[-_](US|GB|CA|AU)/i.test(v.lang) || v.lang === "en");
  const rank = (v: SpeechSynthesisVoice) => {
    const n = v.name;
    if (/Natural/i.test(n) && /(Aria|Jenny|Ana|Michelle|Emma|Ava)/i.test(n)) return 0;
    if (/Natural/i.test(n)) return 1;
    if (/Google US English/i.test(n)) return 2;
    if (/(Samantha|Ava|Allison|Susan|Karen|Serena)/i.test(n)) return 3;
    if (/Google/i.test(n)) return 4;
    if (/en-US/i.test(v.lang)) return 5;
    return 6;
  };
  cached = [...en].sort((a, b) => rank(a) - rank(b))[0] ?? null;
  return cached;
}

if (typeof window !== "undefined" && voiceSupported()) {
  window.speechSynthesis.onvoiceschanged = () => {
    cached = undefined;
    pickVoice();
  };
}

export interface SpeakHandlers {
  onStart?: () => void;
  onEnd?: () => void;
  /** Character index reached (word boundary), for syncing the caption. */
  onBoundary?: (charIndex: number) => void;
}

/** Speak a line, replacing anything Bo was saying. Returns false if silent (muted, unsupported). */
export function speak(text: string, h: SpeakHandlers = {}): boolean {
  if (!voiceSupported() || isMuted()) return false;
  // speech needs a prior user gesture on the page in most browsers
  const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
  if (ua && !ua.hasBeenActive) return false;
  const s = window.speechSynthesis;
  s.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/—/g, ", "));
  const v = pickVoice();
  if (v) {
    u.voice = v;
    u.lang = v.lang;
  } else u.lang = "en-US";
  u.rate = 0.98;
  u.pitch = 1.12;
  u.volume = 1;
  u.onstart = () => h.onStart?.();
  u.onend = () => h.onEnd?.();
  u.onerror = () => h.onEnd?.();
  u.onboundary = (e) => h.onBoundary?.(e.charIndex);
  s.speak(u);
  return true;
}

export function stopSpeaking() {
  if (voiceSupported()) window.speechSynthesis.cancel();
}
