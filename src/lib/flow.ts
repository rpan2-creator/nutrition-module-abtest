"use client";

import { Phase, Session, updateSession } from "./session";
import { flushNow, track } from "./track";

/** Saves scores and answer sheets to the participant row; tries up to 3 times. */
export async function patchParticipant(id: string, patch: Record<string, unknown>) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch("/api/participant", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      if (r.ok) return;
    } catch {
      /* network error: try again */
    }
    await new Promise((res) => setTimeout(res, 800 * (attempt + 1)));
  }
  /* still recorded per question in the events table */
}

/** Marks the current phase complete and moves the learner to the next one. */
export async function completePhase(
  s: Session,
  from: Phase,
  to: Phase,
  extra: Partial<Session> = {},
  dbPatch: Record<string, unknown> = {},
) {
  track({ phase: from, screen: from, event_type: "phase_complete", meta: dbPatch });
  flushNow();
  updateSession({ phase: to, ...extra });
  await patchParticipant(s.id, { [`${from}_completed_at`]: new Date().toISOString(), ...dbPatch });
}
