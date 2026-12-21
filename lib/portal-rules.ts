/** Pure academic rules for My MIHE, shared by the server and the browser. */

export const GRADE_POINTS: Record<string, number> = { HD: 7, D: 6, C: 5, P: 4, N: 0 };

/** Grade point average on MIHE's 7-point scale. Withdrawn and ungraded units do not count. */
export function gpaOf(grades: string[]): number {
  const counted = grades.filter((g) => g in GRADE_POINTS);
  if (!counted.length) return 0;
  return Math.round((counted.reduce((n, g) => n + GRADE_POINTS[g], 0) / counted.length) * 100) / 100;
}

const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** Two weekly classes clash when they share a weekday and their times overlap. */
export function overlaps(a: { weekday: number; starts: string; ends: string }, b: { weekday: number; starts: string; ends: string }) {
  return a.weekday === b.weekday && minutes(a.starts) < minutes(b.ends) && minutes(b.starts) < minutes(a.ends);
}

export type WithdrawalTiming = "before_census" | "after_census" | "too_late";

/** Dates are yyyy-mm-dd strings, so they compare correctly as text. */
export function withdrawalTiming(today: string, p: { census_on: string; last_withdraw_on: string }): WithdrawalTiming {
  if (today <= p.census_on) return "before_census";
  if (today <= p.last_withdraw_on) return "after_census";
  return "too_late";
}

export const GRADE_BANDS = [
  { grade: "HD", label: "High Distinction", min: 80 },
  { grade: "D", label: "Distinction", min: 70 },
  { grade: "C", label: "Credit", min: 60 },
  { grade: "P", label: "Pass", min: 50 },
] as const;

/**
 * What average mark the student needs on the remaining assessments to reach a target total.
 * Returns null when everything is already marked. A result above 100 means the target is out of reach.
 */
export function neededOnRemaining(items: { weight: number; mark: number | null }[], target: number) {
  const earned = items.reduce((n, i) => n + (i.mark === null ? 0 : (i.mark * i.weight) / 100), 0);
  const remaining = items.reduce((n, i) => n + (i.mark === null ? i.weight : 0), 0);
  if (remaining === 0) return null;
  return Math.max(0, Math.ceil(((target - earned) / remaining) * 100));
}

/** Marks earned so far, as points out of 100 for the whole unit. */
export function earnedSoFar(items: { weight: number; mark: number | null }[]) {
  return Math.round(items.reduce((n, i) => n + (i.mark === null ? 0 : (i.mark * i.weight) / 100), 0) * 10) / 10;
}
