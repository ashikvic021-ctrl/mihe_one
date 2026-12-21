/** Time helpers for weekly classes, in Melbourne time. */

const WEEK = 7 * 1440;

function melbourneParts(d: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Australia/Melbourne", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const weekday = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(get("weekday")) + 1;
  return { weekday, minutes: (Number(get("hour")) % 24) * 60 + Number(get("minute")) };
}

/** Minutes from now until the next weekly occurrence of a class that starts at weekday/hh:mm. */
export function minutesUntilClass(weekday: number, starts: string, now = new Date()) {
  const p = melbourneParts(now);
  const nowMin = (p.weekday - 1) * 1440 + p.minutes;
  const classMin = (weekday - 1) * 1440 + Number(starts.slice(0, 2)) * 60 + Number(starts.slice(3, 5));
  return (classMin - nowMin + WEEK) % WEEK;
}

export function inWords(minutes: number) {
  if (minutes < 60) return `in ${minutes} min`;
  if (minutes < 1440) { const h = Math.round(minutes / 60); return `in ${h} hour${h === 1 ? "" : "s"}`; }
  const d = Math.round(minutes / 1440);
  return `in ${d} day${d === 1 ? "" : "s"}`;
}

export const todayWeekday = (now = new Date()) => melbourneParts(now).weekday;
