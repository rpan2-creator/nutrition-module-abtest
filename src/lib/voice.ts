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

const VKEY = "nm-voice-name";

/** English voices on this device, best-sounding first. */
export function listVoices(): SpeechSynthesisVoice[] {
  if (!voiceSupported()) return [];
  const all = window.speechSynthesis.getVoices();
  const en = all.filter((v) => /^en[-_]/i.test(v.lang) || v.lang === "en");
  const rank = (v: SpeechSynthesisVoice) => {
    const n = v.name;
    if (/(Ava|Emma|Jenny|Aria|Michelle|Ana).*(Natural|Online)|Natural.*(Ava|Emma|Jenny|Aria)/i.test(n)) return 0;
    if (/Natural|Neural|Online/i.test(n)) return 1;
    if (/(Premium|Enhanced)/i.test(n)) return 2;
    if (/Google US English/i.test(n)) return 3;
    if (/^(Ava|Zoe|Allison|Samantha|Susan|Karen|Serena|Tessa|Moira)/i.test(n)) return 4;
    if (/Google/i.test(n)) return 5;
    if (/en-US/i.test(v.lang)) return 6;
    return 7;
  };
  return [...en].sort((a, b) => rank(a) - rank(b));
}

export function getVoiceName(): string | null {
  try {
    return localStorage.getItem(VKEY);
  } catch {
    return null;
  }
}
export function setVoiceName(n: string) {
  try {
    localStorage.setItem(VKEY, n);
  } catch {}
  cached = undefined;
}

function pickVoice(): SpeechSynthesisVoice | null {
  if (cached) return cached;
  const list = listVoices();
  if (!list.length) return null;
  const want = getVoiceName();
  cached = (want && list.find((v) => v.name === want)) || list[0];
  return cached;
}

/* ── tiny sound effects (Web Audio, generated on the device) ── */
let ctx: AudioContext | null = null;
export function sfx(kind: "pop" | "happy" | "miss" | "tap") {
  if (typeof window === "undefined" || isMuted()) return;
  const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
  if (ua && !ua.hasBeenActive) return;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = ctx ?? new AC();
    const now = ctx.currentTime;
    const notes: [number, number, number][] =
      kind === "happy" ? [[660, 0, 0.09], [880, 0.08, 0.09], [1175, 0.16, 0.16]] : kind === "miss" ? [[330, 0, 0.12], [262, 0.1, 0.18]] : kind === "tap" ? [[900, 0, 0.05]] : [[520, 0, 0.06], [780, 0.05, 0.08]];
    for (const [f, t, d] of notes) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(f, now + t);
      g.gain.setValueAtTime(0.0001, now + t);
      g.gain.exponentialRampToValueAtTime(0.08, now + t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + t + d);
      o.connect(g).connect(ctx.destination);
      o.start(now + t);
      o.stop(now + t + d + 0.02);
    }
  } catch {
    /* audio not available */
  }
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
  // natural/neural voices sound best near their defaults; older voices get a brighter, friendlier pitch
  const natural = !!v && /Natural|Neural|Online|Premium|Enhanced/i.test(v.name);
  u.rate = natural ? 1.04 : 1.0;
  u.pitch = natural ? 1.05 : 1.18;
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
