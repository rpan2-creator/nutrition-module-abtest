import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { ACTIVE_WINDOW_MIN, TARGET_PER_GROUP, T_PARTICIPANTS } from "@/lib/tables";

export const dynamic = "force-dynamic";

/** Rows that are the team's own tests, never counted. */
const NOT_REAL = '("preview","direct_entry","claude_smoke_test")';

/**
 * Balanced random assignment, aimed at equal numbers of people who FINISH.
 *
 * Each version's load = people who finished the post-check + people who started
 * in the last ACTIVE_WINDOW_MIN minutes and may still be working. A new learner
 * goes to the version with the smaller load; a tie is a coin flip. A dropout stops
 * counting once the window passes, so the next learner refills that version.
 * Target: TARGET_PER_GROUP finishers per version. Once a version's load reaches
 * the target, everyone goes to the other one; once both have, the study is full
 * and /start turns new people away. Because a dropout's place reopens after the
 * window, this ends at exactly N / N finishers.
 *
 * If the database is unreachable it falls back to a plain coin flip.
 */
export async function GET() {
  const coin = Math.random() < 0.5 ? "A" : "B";
  const db = supabaseAdmin();
  if (!db) return NextResponse.json({ condition: coin, method: "coin" });

  const since = new Date(Date.now() - ACTIVE_WINDOW_MIN * 60_000).toISOString();
  const real = () => db.from(T_PARTICIPANTS).select("id", { count: "exact", head: true }).not("background", "in", NOT_REAL);

  const load = async (c: "A" | "B") => {
    const [finished, active] = await Promise.all([
      real().eq("condition", c).not("post_completed_at", "is", null),
      real().eq("condition", c).is("post_completed_at", null).gte("created_at", since),
    ]);
    if (finished.error) throw finished.error;
    if (active.error) throw active.error;
    return { finished: finished.count ?? 0, active: active.count ?? 0 };
  };

  try {
    const [a, b] = await Promise.all([load("A"), load("B")]);
    const la = a.finished + a.active;
    const lb = b.finished + b.active;
    const counts = { A: a, B: b, target: TARGET_PER_GROUP };
    const T = TARGET_PER_GROUP;
    if (la >= T && lb >= T) return NextResponse.json({ full: true, condition: coin, method: "full", counts });
    const condition = la >= T ? "B" : lb >= T ? "A" : la === lb ? coin : la < lb ? "A" : "B";
    return NextResponse.json({ condition, method: "balanced_finishers", counts });
  } catch {
    return NextResponse.json({ condition: coin, method: "coin" });
  }
}
