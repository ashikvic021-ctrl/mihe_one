import { clock, countdownLabel, daysUntil, fmtMoney, fmtTime, melbourneParts, toDate } from "./format";
import type { Assessment, ClassItem, Fee, PortalData, Student, Task, Unit } from "./types";

const DAY_INDEX: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** Next time a weekly class runs, in Melbourne time. */
export function nextClassOccurrence(cls: Pick<ClassItem, "day" | "start">, from: Date = clock()) {
  const target = DAY_INDEX[cls.day];
  if (target === undefined) return null;
  const [hh, mm] = cls.start.split(":").map(Number);
  const p = melbourneParts(from);
  const todayIdx = DAY_INDEX[p.weekday] ?? 0;
  // Melbourne wall-clock time of the class on today's date, converted with the current offset.
  const offsetMs = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(from.getTime() / 60000) * 60000;
  let diff = (target - todayIdx + 7) % 7;
  let when = Date.UTC(p.year, p.month - 1, p.day + diff, hh, mm) - offsetMs;
  if (diff === 0 && when < from.getTime()) {
    diff = 7;
    when = Date.UTC(p.year, p.month - 1, p.day + diff, hh, mm) - offsetMs;
  }
  return new Date(when);
}

export function classesOnDay<T extends Pick<ClassItem, "day" | "start">>(classes: T[], dayName: string) {
  return classes.filter((c) => c.day === dayName).sort((a, b) => a.start.localeCompare(b.start));
}

export const openTasks = (tasks: Task[] = []) => tasks.filter((t) => t.status !== "completed");
export const mandatoryTasks = (tasks: Task[] = []) => openTasks(tasks).filter((t) => t.mandatory);

export function isOverdue(task: Task, now: Date = clock()) {
  const d = toDate(task.due);
  return d ? d.getTime() < now.getTime() && task.status !== "completed" : false;
}

export const owing = (f: Fee) => Number(f.amount) - Number(f.paid || 0);

export function feeTotals(fees: Fee[] = []) {
  const outstanding = fees.filter((f) => f.status !== "paid");
  const overdue = outstanding.filter((f) => f.status === "overdue");
  const upcoming = outstanding.filter((f) => f.status !== "overdue");
  const sum = (list: Fee[]) => list.reduce((total, f) => total + owing(f), 0);
  const nextDue = upcoming
    .map((f) => ({ fee: f, date: toDate(f.due) }))
    .filter((x): x is { fee: Fee; date: Date } => !!x.date)
    .sort((a, b) => a.date.getTime() - b.date.getTime())[0];
  return {
    outstanding: sum(outstanding), overdue: sum(overdue), upcoming: sum(upcoming),
    nextDueDate: nextDue?.date ?? null, nextDueAmount: nextDue ? owing(nextDue.fee) : 0,
    overdueCount: overdue.length, outstandingCount: outstanding.length,
  };
}

export function courseProgress(student: Student | undefined, units: Unit[] = []) {
  const passed = units.filter((u) => u.status === "passed");
  const credits = passed.reduce((n, u) => n + (u.credit_points || 0), 0);
  const required = student?.credits_required || units.reduce((n, u) => n + (u.credit_points || 0), 0) || 1;
  return { passedCount: passed.length, totalCount: student?.units_total || units.length, credits, required, percent: Math.min(100, Math.round((credits / required) * 100)) };
}

export function unitMarkSoFar(assessments: Assessment[] = [], unitCode: string) {
  const marked = assessments.filter((a) => a.unit_code === unitCode && a.mark !== null && a.mark !== undefined);
  if (!marked.length) return null;
  const totalWeight = marked.reduce((n, a) => n + Number(a.weight || 0), 0);
  if (!totalWeight) return null;
  const earned = marked.reduce((n, a) => n + (Number(a.mark) / Number(a.out_of || 100)) * Number(a.weight || 0), 0);
  return Math.round((earned / totalWeight) * 100);
}

export function nextAssessmentFor(assessments: Assessment[] = [], unitCode: string) {
  return assessments
    .filter((a) => a.unit_code === unitCode && (a.status === "due" || a.status === "upcoming"))
    .map((a) => ({ ...a, _date: toDate(a.due) as Date }))
    .filter((a) => a._date)
    .sort((a, b) => a._date.getTime() - b._date.getTime())[0];
}

export type NextUpItem = { id: string; kind: "class" | "assessment" | "fee"; when: Date; title: string; meta: string; actionLabel: string; to: string };

export function nextUpItems(data: PortalData | null, limit = 3, now: Date = clock()): NextUpItem[] {
  if (!data) return [];
  const items: NextUpItem[] = [];
  (data.classes || []).forEach((cls) => {
    const when = nextClassOccurrence(cls, now);
    if (!when) return;
    items.push({ id: `class-${cls.id}`, kind: "class", when, title: `${cls.unit_code} ${cls.type}`, meta: `${cls.room} · ${cls.unit_title}`, actionLabel: "View timetable", to: "/me/timetable" });
  });
  (data.assessments || []).filter((a) => a.status === "due" || a.status === "upcoming").forEach((a) => {
    const when = toDate(a.due);
    if (!when) return;
    items.push({ id: `assessment-${a.id}`, kind: "assessment", when, title: a.title, meta: `${a.unit_code} · ${a.weight}% weighting`, actionLabel: "Open unit", to: "/me/assessments" });
  });
  (data.fees || []).filter((f) => f.status !== "paid").forEach((f) => {
    const when = toDate(f.due);
    if (!when) return;
    items.push({ id: `fee-${f.id}`, kind: "fee", when, title: `${fmtMoney(owing(f))} due`, meta: f.description, actionLabel: f.status === "overdue" ? "Pay now" : "View fees", to: "/me/fees" });
  });
  return items.filter((i) => i.when.getTime() >= now.getTime() - 86400000).sort((a, b) => a.when.getTime() - b.when.getTime()).slice(0, limit);
}

export function nextUpSubtitle(item: NextUpItem, now: Date = clock()) {
  const mins = Math.round((item.when.getTime() - now.getTime()) / 60000);
  if (mins < 0) return countdownLabel(item.when, now);
  if (mins < 60) return `In ${Math.max(1, mins)} min · ${fmtTime(item.when)}`;
  const days = daysUntil(item.when, now);
  if (days === 0) return `Today · ${fmtTime(item.when)}`;
  if (days === 1) return `Tomorrow · ${fmtTime(item.when)}`;
  return `${countdownLabel(item.when, now)} · ${fmtTime(item.when)}`;
}

export function assessmentScore(assessments: Assessment[] = []) {
  const marked = assessments.filter((a) => a.mark !== null && a.mark !== undefined);
  if (!marked.length) return { earned: 0, weight: 0, percent: null as number | null };
  const earned = marked.reduce((n, a) => n + (Number(a.mark) / Number(a.out_of || 100)) * Number(a.weight || 0), 0);
  const weight = marked.reduce((n, a) => n + Number(a.weight || 0), 0);
  return { earned: Math.round(earned), weight, percent: weight ? Math.round((earned / weight) * 100) : null };
}
