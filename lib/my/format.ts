/** Formatting helpers for My MIHE. Everything is shown in Melbourne time. */
const TZ = "Australia/Melbourne";
type DateLike = string | number | Date | null | undefined;

/** The current time. A function so render code reads the clock in one place. */
export const clock = () => new Date();

export function toDate(value: DateLike): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function fmtDate(value: DateLike, { year = true }: { year?: boolean } = {}) {
  const d = toDate(value);
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", ...(year ? { year: "numeric" } : {}), timeZone: TZ }).format(d);
}

export function fmtDateShort(value: DateLike) {
  const d = toDate(value);
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", timeZone: TZ }).format(d);
}

export function fmtDayLong(value: DateLike) {
  const d = toDate(value);
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-AU", { weekday: "long", day: "numeric", month: "long", timeZone: TZ }).format(d);
}

export function fmtTime(value: DateLike) {
  const d = toDate(value);
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-AU", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ }).format(d).replace(" ", " ").toLowerCase();
}

export function fmtMonth(value: DateLike) {
  const d = toDate(value);
  return d ? new Intl.DateTimeFormat("en-AU", { month: "short", timeZone: TZ }).format(d) : "";
}

export function fmtMoney(amount: number | string | null | undefined, { cents = true }: { cents?: boolean } = {}) {
  const n = Number(amount || 0);
  return new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 }).format(n);
}

export function fmtNumber(n: number | string | null | undefined, decimals = 0) {
  return new Intl.NumberFormat("en-AU", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(Number(n || 0));
}

export function melbourneParts(date: Date = clock()) {
  const parts = new Intl.DateTimeFormat("en-AU", {
    timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false, weekday: "short", day: "numeric", month: "numeric", year: "numeric",
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value;
  return { hour: Number(get("hour")) % 24, minute: Number(get("minute")), weekday: get("weekday") ?? "", day: Number(get("day")), month: Number(get("month")), year: Number(get("year")) };
}

export function greeting(date: Date = clock()) {
  const { hour } = melbourneParts(date);
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** Whole days between two dates, counted on Melbourne calendar days. */
export function daysUntil(value: DateLike, from: Date = clock()) {
  const d = toDate(value);
  if (!d) return null;
  const a = melbourneParts(d);
  const b = melbourneParts(from);
  return Math.round((Date.UTC(a.year, a.month - 1, a.day) - Date.UTC(b.year, b.month - 1, b.day)) / 86400000);
}

export function countdownLabel(value: DateLike, from: Date = clock()) {
  const n = daysUntil(value, from);
  if (n === null) return "No date";
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Overdue by 1 day";
  if (n < 0) return `Overdue by ${Math.abs(n)} days`;
  return `In ${n} days`;
}

export function ageLabel(value: DateLike, from: Date = clock()) {
  const d = toDate(value);
  if (!d) return "";
  const mins = Math.round((from.getTime() - d.getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return fmtDateShort(d);
}

export function initials(name = "") {
  return name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
}

export function isoDateOnly(value: DateLike) {
  const d = toDate(value);
  if (!d) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** The moment a Melbourne wall-clock time happens on a given Melbourne date (YYYY-MM-DD, HH:MM). */
export function melbAt(dateKey: string, hhmm: string) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const [hh, mm] = hhmm.split(":").map(Number);
  const guess = new Date(Date.UTC(y, m - 1, d, hh, mm));
  const p = melbourneParts(guess);
  const offset = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - guess.getTime();
  return new Date(guess.getTime() - offset);
}
