# What's in your bowl? · A/B study version

This is the SD5 A/B study build of the nutrition module. Content, interactions and lesson structure are the same as the main site; only the study design differs.

## Study design

- **Question:** does writing a self-explanation and comparing it with a model explanation, added to the same interactive practice, improve learning and transfer?
- **Version A (control):** after each chapter's main task, the learner reads a "Key point" card with the model explanation.
- **Version B (innovative principle):** after the same task, the learner writes one sentence (food or amount → role → why it helps here), then sees the same model explanation and ticks a three-item self-check.
- **One explanation step per chapter:** 1.1 role tagging · 2.1 Sam's energy use · 3.2 two plates that look alike · 4.1 fix the pasta lunch. The snack lesson has no explanation step in either version.
- **Held constant:** slides, images, practice tasks and feedback, model explanation text, predict-first activities for everyone, identical pre-check (form A) and post-check (form B) in both versions, gating.
- **Measures:** pre/post score and gain, transfer item A14/B14 (a situation not practiced in the module), written item A12/B12 (reported separately), time on each step, written explanations and self-check ticks.
- **Assignment:** one link for everyone, balanced on people who *finish*. After consent on /start, each learner goes to the version with the smaller load (finished + started in the last 120 min and still working), with a coin flip on a tie. Someone who hasn't finished after 120 min counts as a dropout and their place is refilled.
- **Target:** 10 finishers per version (change with `NEXT_PUBLIC_STUDY_TARGET_PER_GROUP`). Once a version has 10 finished or still working, everyone new goes to the other; once both do, /start says the study is full. In simulation with 15–30% dropouts this ended at exactly 10/10 every time, needing about 24–29 people to start. `/admin` shows finished / still working / dropped out per version.
- **Blinding:** participants are never told their version. Version names, the A/B description on the home page and the version strip appear only in team preview mode (`?preview=1`). In preview, the team can force a version with `?v=A` or `?v=B`, e.g. `/start?preview=1&v=B`; preview sessions are saved as `background = "preview"` and left out of the study data and the balance count.
- **Data:** tables `ab_participants` and `ab_events` (see `supabase/schema.sql`), separate from the earlier study. Dashboard at `/admin`.

---

# What's in your bowl? — a practical nutrition learning module

Team 10's e-learning unit: a 10-minute pre-check, a 30-minute learning module, and a 10-minute post-check, with every answer, click, and time-on-screen recorded for analysis.

## Flow

| Page | What happens |
| --- | --- |
| `/` | Scroll-driven hero: a bowl opens into its ingredients, each labelled by nutritional role |
| `/start` | Consent statement (edit `src/content/study.ts`), nutrition background, level of study (undergraduate / master's / PhD / other), and "Yes, I am 18 or older and agree" / "No". Assigns an anonymous ID and, at random, a version (`A` / `B`) that the learner is not shown. Pre-check is always form A, post-check always form B |
| `/pre` | Form A, one question per screen, no feedback |
| `/learn` | 4 parts, 14 screens: nutrients & energy · daily energy use (BMR/TDEE/BMI) · portions by hand · adjusting plates & snacks |
| `/post` | Form B |
| `/done` | Pre vs post score and explanations |
| `/admin` | Password-protected dashboard + CSV export |

Content lives in `src/content/tests.ts` (test items, tagged by knowledge component) and `src/components/module/Part1–4.tsx` (module screens).

## Setup

1. **Supabase**: Vercel → Project → Storage → Connect → Supabase (or create a project at supabase.com and add the env vars yourself). Then Supabase → SQL Editor → run `supabase/schema.sql`.
2. **Vercel env vars**: `ADMIN_PASSWORD`, and optionally `NEXT_PUBLIC_POSTHOG_KEY`. See `.env.example`.
3. Deploy this as **one** Vercel project and share its single link with every participant. Do not set `NEXT_PUBLIC_FIXED_VERSION`; it is no longer used.
4. Redeploy.

Without Supabase the site still works; nothing is saved.

## Data

- `participants`: condition, test order, background, education level, pre/post scores, completion times, and the full pre/post answer sheets (`pre_answers`, `post_answers`: every question's answer and whether it was correct). Every pre/post question must be answered; there is no skip. Learners can go back ONE question (only from the newest one) to change an answer: the final answer is scored, and each entry also keeps `first_answer`, `first_correct`, `changed` and `time_ms` across visits.
- `/admin` → **Answer sheets**: every participant × every pre/post question (✓ ✗ – ✎), % correct per question for A and B, and `answer_sheets.csv` (1 / 0 per question, the answer text, and `_changed` / `_first_answer` columns); a summary shows how many answers each version changed, and whether wrong→right or right→wrong.
- `events`: one row per interaction — `phase`, `screen`, `event_type` (`page_view`, `page_leave`, `click`, `answer`, `slider`, …), `item_id`, `kc`, `response`, `correct`, `attempt`, `duration_ms`.
- PostHog (if configured): session replays, identified by participant ID. Recording starts only after the learner agrees on /start, and the consent text mentions it automatically when a PostHog key is set.

## Images

Food photos are AI-generated. The repo ships small placeholders; `bash scripts/fetch-images.sh` swaps in full-resolution versions (links valid until about 2026-11-17).

## Develop

```bash
npm install
npm run dev
```
