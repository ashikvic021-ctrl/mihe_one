/**
 * Ask MIHE: rules-based answers from the student's own record (ADR-006, no language model).
 * It explains; it never changes an enrolment, fee or result.
 */
import { ATTENDANCE_THRESHOLD, PASS_MARK } from "./config";
import { feeTotals, nextAssessmentFor, nextClassOccurrence, openTasks } from "./derive";
import { countdownLabel, daysUntil, fmtDate, fmtDayLong, fmtMoney, fmtTime } from "./format";
import type { PortalData } from "./types";

export type AskReply = { text: string; sources: string[]; actions: { label: string; to: string }[] };

export function suggestedQuestions(data?: PortalData) {
  const enrolled = data?.units.filter((u) => u.status === "enrolled") ?? [];
  return [
    "When is my next class?",
    "How much do I owe?",
    `Can I still withdraw from ${enrolled[2]?.code ?? enrolled[0]?.code ?? "a unit"} without a fail?`,
    `What do I need to pass ${enrolled[0]?.code ?? "my unit"}?`,
  ];
}

export function answerLocally(question: string, data: PortalData): AskReply {
  const q = (question || "").toLowerCase();
  const sources: string[] = [];
  const actions: { label: string; to: string }[] = [];
  const enrolled = data.units.filter((u) => u.status === "enrolled");

  if (/class|timetable|lecture|tutorial|lab\b/.test(q)) {
    const upcoming = data.classes
      .map((c) => ({ cls: c, when: nextClassOccurrence(c) }))
      .filter((x): x is { cls: (typeof data.classes)[number]; when: Date } => !!x.when)
      .sort((a, b) => a.when.getTime() - b.when.getTime())[0];
    if (!upcoming) return { text: "You don't have any classes scheduled in the current timetable.", sources: ["Timetable"], actions: [{ label: "Open timetable", to: "/me/timetable" }] };
    return {
      text: `Your next class is ${upcoming.cls.unit_code} ${upcoming.cls.type} on ${fmtDayLong(upcoming.when)} at ${fmtTime(upcoming.when)}, in room ${upcoming.cls.room}.`,
      sources: ["Timetable"], actions: [{ label: "Open timetable", to: "/me/timetable" }],
    };
  }
  if (/owe|fee|pay|balance|instalment|invoice/.test(q)) {
    const totals = feeTotals(data.fees);
    sources.push("Fees and payments");
    actions.push({ label: "Open fees", to: "/me/fees" });
    if (totals.outstanding === 0) return { text: "You have nothing outstanding on your account right now.", sources, actions };
    const overdue = totals.overdue > 0 ? ` Of that, ${fmtMoney(totals.overdue)} is overdue.` : "";
    const next = totals.nextDueDate ? ` The next instalment of ${fmtMoney(totals.nextDueAmount)} is due ${fmtDate(totals.nextDueDate)}.` : "";
    return { text: `You owe ${fmtMoney(totals.outstanding)} in total.${overdue}${next}`, sources, actions };
  }
  if (/gpa|grade|mark|result/.test(q)) {
    const marks = enrolled.map((u) => {
      const next = nextAssessmentFor(data.assessments, u.code);
      return next ? `${u.code} next has ${next.title} worth ${next.weight}%.` : null;
    }).filter(Boolean);
    return {
      text: `Your course GPA is ${Number(data.student.gpa).toFixed(1)} out of 7, and your academic standing is ${data.student.standing === "good" ? "good" : data.student.standing}. ${marks[0] || ""}`.trim(),
      sources: ["Results"], actions: [{ label: "Open results", to: "/me/results" }],
    };
  }
  if (/withdraw|census|drop|quit/.test(q)) {
    const unit = enrolled.find((u) => q.includes(u.code.toLowerCase())) || enrolled[0];
    if (!unit) return { text: "You aren't enrolled in any units this period, so there's nothing to withdraw from.", sources: ["My course"], actions: [{ label: "Open enrolment", to: "/me/enrolment" }] };
    const censusIn = daysUntil(data.period.census) ?? 0;
    const withdrawIn = daysUntil(data.period.lastWithdraw) ?? 0;
    const intro = censusIn >= 0
      ? `The census date for this period is ${fmtDate(data.period.census)} (${countdownLabel(data.period.census).toLowerCase()}). If you withdraw before then, ${unit.code} won't appear on your record and your fees are adjusted.`
      : `The census date for this period passed on ${fmtDate(data.period.census)}. If you withdraw now, ${unit.code} will show as withdrawn without fail, and the tuition for it stays charged.`;
    const tail = withdrawIn >= 0
      ? ` The last date to withdraw without a fail is ${fmtDate(data.period.lastWithdraw)}.`
      : " The last date to withdraw without a fail has passed, so withdrawing now would record a fail.";
    return { text: `${intro}${tail} Withdrawals go through the normal rules — I can't action one for you.`, sources: ["Census dates", "My course"], actions: [{ label: "Open enrolment", to: "/me/enrolment" }] };
  }
  if (/assignment|due|deadline|assessment|exam/.test(q)) {
    const upcoming = data.assessments.filter((a) => a.status === "due" || a.status === "upcoming").sort((a, b) => a.due.localeCompare(b.due));
    if (!upcoming.length) return { text: "You have no assessments outstanding right now.", sources: ["Assessments"], actions: [{ label: "Open assessments", to: "/me/assessments" }] };
    const next = upcoming[0];
    return {
      text: `Your next assessment is ${next.title} for ${next.unit_code}, worth ${next.weight}%, due ${fmtDate(next.due)} (${countdownLabel(next.due)}). You have ${upcoming.length} assessments still to come this period.`,
      sources: ["Assessments"], actions: [{ label: "Open assessments", to: "/me/assessments" }],
    };
  }
  if (/attendance/.test(q)) {
    const above = data.student.attendance >= ATTENDANCE_THRESHOLD;
    return {
      text: `Your attendance this period is ${data.student.attendance}%, against a ${ATTENDANCE_THRESHOLD}% threshold. ${above ? "You're above the threshold." : "You're below the threshold — talk to Student HQ if something is getting in the way."}`,
      sources: ["My course"], actions: [{ label: "Open my course", to: "/me/course" }],
    };
  }
  if (/task|to.?do|mandatory|action/.test(q)) {
    const open = openTasks(data.tasks);
    const mandatory = open.filter((t) => t.mandatory);
    const first = mandatory[0] || open[0];
    return {
      text: open.length
        ? `You have ${open.length} open tasks, ${mandatory.length} of them mandatory. The most urgent is "${first.title}", due ${fmtDate(first.due)}.`
        : "You have no open tasks. Nice work.",
      sources: ["Tasks"], actions: [{ label: "Open tasks", to: "/me/tasks" }],
    };
  }
  if (/pass|need|what.?if|credit/.test(q)) {
    const unit = enrolled.find((u) => q.includes(u.code.toLowerCase())) || enrolled[0];
    if (!unit) return { text: "You aren't enrolled in any units this period.", sources: ["My course"], actions: [{ label: "Open my course", to: "/me/course" }] };
    const unitAssessments = data.assessments.filter((a) => a.unit_code === unit.code);
    const marked = unitAssessments.filter((a) => a.mark !== null && a.mark !== undefined);
    const earned = marked.reduce((n, a) => n + (Number(a.mark) / Number(a.out_of || 100)) * Number(a.weight || 0), 0);
    const markedWeight = marked.reduce((n, a) => n + Number(a.weight || 0), 0);
    const remaining = 100 - markedWeight;
    const needed = Math.max(0, PASS_MARK - earned);
    return {
      text: `In ${unit.code} you've earned ${earned.toFixed(1)} of the ${markedWeight}% marked so far. To reach the ${PASS_MARK}% pass mark you need ${needed.toFixed(1)} more marks from the remaining ${remaining}% — about ${remaining > 0 ? Math.round((needed / remaining) * 100) : 0}% of what's left.`,
      sources: ["Assessments"], actions: [{ label: "Open what-if calculator", to: "/me/results" }],
    };
  }
  return {
    text: "I can answer questions about your own timetable, fees, results, assessments, tasks and key dates. Try asking when your next class is, how much you owe, or whether you can still withdraw from a unit.",
    sources: ["My MIHE"], actions: [{ label: "Open fees", to: "/me/fees" }, { label: "Open timetable", to: "/me/timetable" }],
  };
}
