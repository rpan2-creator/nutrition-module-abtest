/**
 * This study writes to its own tables, so it can share a Supabase project with the
 * earlier predict/told study without the two data sets ever mixing.
 */
export const T_PARTICIPANTS = "ab_participants";
export const T_EVENTS = "ab_events";

/**
 * How long (minutes) someone who started but hasn't finished still holds their
 * place when assigning versions. The study takes about 50 minutes; after this long
 * without finishing they count as a dropout and the next learner takes the place.
 */
export const ACTIVE_WINDOW_MIN = 120;

/**
 * Finishers wanted in each version. Assignment fills both groups to this number,
 * then /start says the study is full, so the study ends at exactly N / N.
 * Override with NEXT_PUBLIC_STUDY_TARGET_PER_GROUP in Vercel if the plan changes.
 */
export const TARGET_PER_GROUP = Number(process.env.NEXT_PUBLIC_STUDY_TARGET_PER_GROUP) || 10;
