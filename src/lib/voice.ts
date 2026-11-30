"use client";

/**
 * Bo's voice: pre-recorded audio files (public/voice/<id>.mp3), the same on
 * every device. Captions are always shown, so muting or a failed load only
 * loses the sound. Browsers only allow sound after the learner has tapped
 * something, so the first tap anywhere unlocks audio ("Turn on Bo's voice"
 * does this explicitly). Identical in both study versions.
 */

const KEY = "nm-voice-muted";
const listeners = new Set<(muted: boolean) => void>();

type Manifest = { ids: Record<string, string>; texts: Record<string, string> };
let manifest: Manifest | null = null;
let loading: Promise<Manifest | null> | null = null;
let audio: HTMLAudioElement | null = null;
let unlocked = false;
let ctx: AudioContext | null = null;

function loadManifest() {
  if (manifest || typeof window === "undefined") return Promise.resolve(manifest);
  loading ??= fetch("/voice/manifest.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((m: Manifest | null) => (manifest = m))
    .catch(() => null);
  return loading;
}
if (typeof window !== "undefined") void loadManifest();

export function voiceSupported() {
  return typeof window !== "undefined" && typeof Audio !== "undefined";
}

/** Muted until the learner turns the voice on (remembered). */
export function isMuted() {
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem(KEY) !== "0";
  } catch {
    return true;
  }
}
export function hasChosen() {
  try {
    return localStorage.getItem(KEY) !== null;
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
  else unlock();
  listeners.forEach((f) => f(m));
}

export function onMuteChange(f: (muted: boolean) => void) {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
}

/** Call from a user gesture: primes the audio element so later plays are allowed (iOS / Safari). */
export function unlock() {
  if (typeof window === "undefined" || unlocked) return;
  try {
    audio ??= new Audio();
    audio.preload = "auto";
    audio.muted = true;
    audio.src = "/voice/silence.mp3";
    void audio.play().then(
      () => {
        audio!.pause();
        audio!.muted = false;
        unlocked = true;
      },
      () => {
        audio!.muted = false;
      },
    );
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx ??= new AC();
    void ctx.resume();
  } catch {
    /* no audio */
  }
}
if (typeof window !== "undefined") {
  const first = () => {
    if (!isMuted()) unlock();
    window.removeEventListener("pointerdown", first);
    window.removeEventListener("keydown", first);
  };
  window.addEventListener("pointerdown", first);
  window.addEventListener("keydown", first);
}

/** Fade the current line out quickly (when the learner starts doing something). */
export function fadeStop() {
  const a = audio;
  if (!a || a.paused) return;
  const v0 = a.volume;
  let k = 0;
  const t = setInterval(() => {
    k++;
    a.volume = Math.max(0, v0 * (1 - k / 6));
    if (k >= 6) {
      clearInterval(t);
      stopSpeaking();
      a.volume = 1;
    }
  }, 30);
}

export function stopSpeaking() {
  if (audio) {
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
  }
}

/**
 * Play a pre-recorded line. Looks up `id` first, then the exact text.
 * Returns true if a recording will play.
 */
export function speak(text: string, opts: { id?: string; onStart?: () => void; onEnd?: () => void } = {}): boolean {
  if (typeof window === "undefined" || isMuted()) return false;
  const m = manifest;
  if (!m) {
    void loadManifest();
    return false;
  }
  const file = (opts.id && m.ids[opts.id]) || m.texts[text.trim()];
  if (!file) return false;
  try {
    audio ??= new Audio();
    stopSpeaking();
    audio.src = `/voice/${file}`;
    audio.volume = 1;
    audio.onended = () => opts.onEnd?.();
    audio.onerror = () => opts.onEnd?.();
    const p = audio.play();
    opts.onStart?.();
    p?.catch(() => opts.onEnd?.());
    return true;
  } catch {
    return false;
  }
}

/** Soft interface sounds (WebAudio, no files). */
export function sfx(kind: "pop" | "happy" | "miss" | "tap") {
  if (typeof window === "undefined" || isMuted() || !ctx) return;
  try {
    const now = ctx.currentTime;
    const notes: [number, number, number][] =
      kind === "happy" ? [[660, 0, 0.12], [880, 0.09, 0.18]] : kind === "miss" ? [[392, 0, 0.16]] : kind === "tap" ? [[880, 0, 0.05]] : [[520, 0, 0.06], [700, 0.05, 0.09]];
    for (const [f, t, d] of notes) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(f, now + t);
      g.gain.setValueAtTime(0.0001, now + t);
      g.gain.exponentialRampToValueAtTime(0.045, now + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + t + d);
      o.connect(g).connect(ctx.destination);
      o.start(now + t);
      o.stop(now + t + d + 0.02);
    }
  } catch {
    /* audio not available */
  }
}

/* kept for older imports */
export const listVoices = () => [] as { name: string; lang: string }[];
export const getVoiceName = () => null as string | null;
export const setVoiceName = (_n: string) => {};
export const pickVoice = () => null;
