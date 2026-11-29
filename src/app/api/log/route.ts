import { NextResponse } from "next/server";
import { T_EVENTS, T_PARTICIPANTS } from "@/lib/tables";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const MAX_BATCH = 200;
const ALLOWED = [
  "client_ts",
  "participant_id",
  "condition",
  "phase",
  "screen",
  "event_type",
  "item_id",
  "kc",
  "response",
  "correct",
  "attempt",
  "duration_ms",
  "meta",
] as const;

export async function POST(req: Request) {
  const db = supabaseAdmin();
  if (!db) return NextResponse.json({ ok: false, reason: "database not configured" });

  let body: { events?: Record<string, unknown>[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, reason: "invalid JSON" }, { status: 400 });
  }
  const events = (body.events ?? []).slice(0, MAX_BATCH).map((e) => {
    const row: Record<string, unknown> = {};
    for (const k of ALLOWED) if (e[k] !== undefined) row[k] = e[k];
    if (typeof row.duration_ms === "number") row.duration_ms = Math.round(row.duration_ms);
    return row;
  });
  if (!events.length) return NextResponse.json({ ok: true, inserted: 0 });

  // Make sure each participant exists before their events are saved. Normally /start
  // creates the row; if that request was lost, add a minimal one (never overwrites).
  const people = new Map<string, string>();
  for (const e of events) {
    const id = e.participant_id;
    if (typeof id === "string" && !people.has(id)) people.set(id, e.condition === "B" ? "B" : "A");
  }
  if (people.size) {
    await db
      .from(T_PARTICIPANTS)
      .upsert(
        [...people].map(([id, condition]) => ({ id, condition, test_order: "AB" })),
        { onConflict: "id", ignoreDuplicates: true },
      );
  }

  const { error } = await db.from(T_EVENTS).insert(events);
  if (error) return NextResponse.json({ ok: false, reason: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, inserted: events.length });
}
