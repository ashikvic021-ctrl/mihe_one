/**
 * Synthetic data for the My MIHE student portal (db/migrations/0002_student_portal.sql).
 *
 * Runs once: from db/seed.ts on a new database, and from lib/db.ts for a database that was seeded
 * before the portal existed. Everything is fictional. Dates are relative to "now" so the demo
 * always sits in Week 6 of the current trimester.
 */
import { WORKFLOWS } from "./workflows";
import type { Queryable } from "@/lib/workflow/engine";

export const DEMO_STUDENT = "MIHE-260041";
const DAY = 86400000;

/** [code, name, core, prerequisites] in study-plan order. */
const BIT_UNITS: [string, string, boolean, string[]][] = [
  ["ICT101", "Introduction to Information Technology", true, []],
  ["ICT102", "Programming Fundamentals", true, []],
  ["BUS101", "Business Communication", true, []],
  ["ICT103", "Computer Systems", true, []],
  ["MTH101", "Discrete Mathematics", true, []],
  ["ICT104", "Web Fundamentals", true, []],
  ["ICT105", "Object-Oriented Programming", true, ["ICT102"]],
  ["ICT106", "Systems Analysis and Design", true, []],
  ["ICT107", "Introduction to Databases", true, []],
  ["ICT108", "Networking Fundamentals", true, ["ICT103"]],
  ["BUS102", "Professional Ethics", true, []],
  ["ICT109", "Human-Computer Interaction", false, []],
  ["ICT110", "Operating Systems", true, ["ICT103"]],
  ["ICT111", "Data Structures and Algorithms", true, ["ICT105"]],
  ["ICT112", "Cyber Security Fundamentals", false, []],
  ["ICT201", "Database Systems", true, ["ICT107"]],
  ["ICT202", "Web Development", true, ["ICT104"]],
  ["ICT203", "Network Administration", true, ["ICT108"]],
  ["BUS210", "Professional Practice", true, []],
  ["ICT204", "Software Engineering", true, ["ICT105"]],
  ["ICT205", "Cloud Computing", false, ["ICT203"]],
  ["ICT206", "Mobile App Development", false, ["ICT202"]],
  ["ICT207", "Data Analytics", true, ["ICT201"]],
  ["ICT301", "Capstone Project", true, ["ICT204", "BUS210"]],
];

const PASSED_MARKS = [72, 65, 81, 58, 68, 74, 63, 77, 55, 70, 84, 66, 61, 73, 69];

export const gradeFor = (mark: number) => (mark >= 80 ? "HD" : mark >= 70 ? "D" : mark >= 60 ? "C" : mark >= 50 ? "P" : "N");

export async function seedPortal(db: Queryable, now = Date.now()) {
  const done = await db.query<{ n: number }>(`select count(*)::int n from units`);
  if (done.rows[0].n > 0) return false;
  const student = await db.query<{ id: string }>(`select id from students where id = $1`, [DEMO_STUDENT]);
  if (!student.rows.length) return false;

  const d = (days: number) => new Date(now + days * DAY);
  const ymd = (days: number) => d(days).toISOString().slice(0, 10);
  // A due time of 23:59 in Melbourne (12:59 UTC in daylight saving time).
  const dueAt = (days: number) => `${ymd(days)}T12:59:00Z`;
  const at = (days: number, hhmm: string) => `${ymd(days)}T${hhmm}:00Z`;

  // Study periods: the current trimester began 38 days ago (Week 6). Older ones step back 120 days.
  const periods: [string, string, number][] = [
    ["2025-T1", "Trimester 1, 2025", -638], ["2025-T2", "Trimester 2, 2025", -518], ["2025-T3", "Trimester 3, 2025", -398],
    ["2026-T1", "Trimester 1, 2026", -278], ["2026-T2", "Trimester 2, 2026", -158], ["2026-T3", "Trimester 3, 2026", -38],
    ["2027-T1", "Trimester 1, 2027", 82], ["2027-T2", "Trimester 2, 2027", 202],
  ];
  for (const [id, label, start] of periods) {
    await db.query(`insert into study_periods values ($1,$2,$3,$4,$5,$6)`, [id, label, ymd(start), ymd(start + 21), ymd(start + 58), ymd(start + 84)]);
  }

  await db.query(`update students set commenced_on = $2 where id = $1`, [DEMO_STUDENT, ymd(-638)]);
  for (const [code, name, core, pre] of BIT_UNITS) {
    await db.query(`insert into units values ($1,$2,'bit',12,$3,$4)`, [code, name, core, pre]);
  }

  // Alex's study plan: 15 passed over five trimesters, 4 enrolled now, 5 planned.
  const plan: [string, string, string, number | null][] = [];
  BIT_UNITS.forEach(([code], i) => {
    if (i < 15) plan.push([code, periods[Math.floor(i / 3)][0], "passed", PASSED_MARKS[i]]);
    else if (i < 19) plan.push([code, "2026-T3", "enrolled", null]);
    else if (i < 23) plan.push([code, "2027-T1", "planned", null]);
    else plan.push([code, "2027-T2", "planned", null]);
  });
  for (const [code, period, status, mark] of plan) {
    await db.query(`insert into enrolments(student_id, unit_code, period_id, status, mark, grade) values ($1,$2,$3,$4,$5,$6)`,
      [DEMO_STUDENT, code, period, status, mark, mark === null ? null : gradeFor(mark)]);
  }

  // Assessments this trimester. Negative day = already due (with a mark), positive = upcoming.
  const assessments: [string, string, string, number, number, number | null][] = [
    ["A-ICT201-1", "ICT201", "Quiz 1", 10, -21, 80], ["A-ICT201-2", "ICT201", "Assignment 1: data model", 25, -7, 72],
    ["A-ICT201-3", "ICT201", "Assignment 2: SQL report", 25, 4, null], ["A-ICT201-4", "ICT201", "Final exam", 40, 44, null],
    ["A-ICT202-1", "ICT202", "Lab portfolio", 20, -14, 85], ["A-ICT202-2", "ICT202", "Project milestone", 30, 2, null],
    ["A-ICT202-3", "ICT202", "Final project", 50, 40, null],
    ["A-ICT203-1", "ICT203", "Practical test 1", 20, -10, 64], ["A-ICT203-2", "ICT203", "Lab report", 30, 9, null],
    ["A-ICT203-3", "ICT203", "Final exam", 50, 45, null],
    ["A-BUS210-1", "BUS210", "Reflective journal", 20, -3, 70], ["A-BUS210-2", "BUS210", "Group presentation", 30, 12, null],
    ["A-BUS210-3", "BUS210", "Professional portfolio", 50, 38, null],
  ];
  for (const [id, unit, title, weight, days, mark] of assessments) {
    await db.query(`insert into assessments values ($1,$2,'2026-T3',$3,$4,$5)`, [id, unit, title, weight, dueAt(days)]);
    if (mark !== null) await db.query(`insert into assessment_results values ($1,$2,$3)`, [DEMO_STUDENT, id, mark]);
  }

  // Timetable. Tutorial B of ICT202 clashes with ICT201 Tutorial A on purpose, to show clash checks.
  const acts: [string, string, string, number, string, string, string, number, boolean][] = [
    ["ICT201-LEC", "ICT201", "lecture", 1, "09:00", "11:00", "Room 101", 120, true],
    ["ICT201-TA", "ICT201", "tutorial", 2, "11:00", "13:00", "Computer Lab 201", 30, true],
    ["ICT201-TB", "ICT201", "tutorial", 3, "14:00", "16:00", "Computer Lab 201", 30, false],
    ["ICT202-LEC", "ICT202", "lecture", 1, "13:00", "15:00", "Room 101", 120, true],
    ["ICT202-TA", "ICT202", "tutorial", 3, "09:00", "11:00", "Computer Lab 201", 30, true],
    ["ICT202-TB", "ICT202", "tutorial", 2, "11:00", "13:00", "Room 102", 30, false],
    ["ICT203-LEC", "ICT203", "lecture", 2, "14:00", "16:00", "Room 101", 120, true],
    ["ICT203-LA", "ICT203", "lab", 4, "10:00", "12:00", "Computer Lab 201", 24, true],
    ["ICT203-LB", "ICT203", "lab", 5, "13:00", "15:00", "Computer Lab 201", 24, false],
    ["BUS210-WS", "BUS210", "workshop", 4, "13:00", "16:00", "Room 102", 40, true],
  ];
  for (const [id, unit, kind, wd, s, e, room, cap, mine] of acts) {
    await db.query(`insert into class_activities values ($1,$2,'2026-T3',$3,$4,$5,$6,$7,'preston',$8)`, [id, unit, kind, wd, s, e, room, cap]);
    if (mine) await db.query(`insert into class_registrations(student_id, activity_id) values ($1,$2)`, [DEMO_STUDENT, id]);
  }

  // Fees: an overdue library fine (with a hold) and next trimester's first instalment.
  await db.query(`insert into invoices values ('INV-260041-LIB',$1,'Library fine — overdue loans',4500,0,$2, now() - interval '30 days') on conflict do nothing`, [DEMO_STUDENT, ymd(-9)]);
  await db.query(`insert into invoices values ('INV-260041-27T1',$1,'Tuition — Trimester 1, 2027 (instalment 1)',370000,0,$2, now() - interval '5 days') on conflict do nothing`, [DEMO_STUDENT, ymd(21)]);
  await db.query(`insert into holds values ('H-260041-1',$1,'Overdue library fine','Release of final results','Pay the A$45.00 library fine or ask Finance for a payment arrangement.',null)`, [DEMO_STUDENT]);

  const tasks: [string, string, string, string, boolean, boolean, string | null, string | null, number, boolean][] = [
    ["ST-1", "Accept the updated Student Agreement (2027)", "The Student Agreement has changed for 2027. You need to accept it before you can enrol in Trimester 1, 2027 units.", "Registry", true, true, "Review and accept", "accept_agreement", 7, false],
    ["ST-2", "Confirm your contact details for census", "Check your address, phone and emergency contact so Registry can report accurate details at census.", "Registry", true, false, "Confirm details", "confirm_details", -2, false],
    ["ST-3", "Form a project group for ICT202", "Groups of 3 or 4. Add your group in the unit's LMS page.", "ICT202", false, false, null, null, 5, false],
    ["ST-4", "Book a session at the academic writing workshop", "", "Personal", false, false, null, null, 6, false],
    ["ST-5", "Return overdue library books", "", "Personal", false, false, null, null, -12, true],
  ];
  for (const [id, title, detail, source, mandatory, blocks, label, kind, due, completed] of tasks) {
    await db.query(`insert into student_tasks(id, student_id, title, detail, source, mandatory, blocks_enrolment, action_label, action_kind, due_at, completed_at) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [id, DEMO_STUDENT, title, detail, source, mandatory, blocks, label, kind, dueAt(due), completed ? d(-11).toISOString() : null]);
  }

  const news: [string, string, string, string, string | null, boolean, boolean, number, boolean][] = [
    ["AN-1", "Trimester 3 census and withdrawal dates", "Census has passed. You can still withdraw from a unit without a fail grade until the last withdrawal date shown in My study. Fees for withdrawn units are not refunded after census.", "Registry", null, true, true, -16, true],
    ["AN-2", "Final exam timetable released", "Your personal exam timetable is now in My MIHE. Check for clashes and contact Registry within 5 days if you have one.", "Registry", null, false, true, -1, false],
    ["AN-3", "ICT202: project brief updated", "The final project brief now includes an accessibility checklist. See the unit page for the updated marking guide.", "ICT202", "bit", false, false, -2, false],
    ["AN-4", "Library extended hours in Weeks 8 to 12", "The Library and Learning Hub at Preston campus stays open until 10 pm on weekdays from Week 8.", "Library", null, false, false, -4, true],
    ["AN-5", "Careers fair: meet 30 employers", "Bring your résumé. Free résumé reviews run all day in the Hub.", "Careers", null, false, false, -6, true],
    ["AN-6", "Scheduled LMS maintenance on Saturday", "The learning platform will be unavailable from 6 am to 10 am on Saturday.", "IT", null, false, false, -8, true],
    ["AN-7", "Wellbeing week activities", "Free yoga, a campus walk and drop-in counselling sessions all week.", "Student Services", null, false, false, -11, true],
    ["AN-8", "Club sign-ups are open", "Join the coding club, the cricket team or start your own club with 5 members.", "Student association", null, false, false, -20, true],
  ];
  for (const [id, title, body, source, prog, pinned, important, days, read] of news) {
    await db.query(`insert into announcements values ($1,$2,$3,$4,$5,$6,$7,$8)`, [id, title, body, source, prog, pinned, important, d(days).toISOString()]);
    if (read) await db.query(`insert into announcement_reads(user_id, announcement_id) values ('u-stu',$1)`, [id]);
  }

  const events: [string, string, string, string, number, string, string, string, number][] = [
    ["EV-1", "Careers fair", "Careers", "Meet employers hiring IT and business graduates.", 3, "00:00", "05:00", "Preston campus, Main hall", 300],
    ["EV-2", "Exam preparation workshop", "Study skills", "Plan your revision and practise exam technique.", 5, "02:00", "03:30", "Preston campus, Room 102", 40],
    ["EV-3", "Coding club hack night", "Clubs", "Build something in three hours. Pizza provided.", 8, "07:00", "10:00", "Preston campus, Computer Lab 201", 30],
    ["EV-4", "International student meetup", "Community", "Meet other international students and the student support team.", 10, "05:00", "07:00", "City campus, Student lounge", 60],
    ["EV-5", "Wellbeing walk", "Wellbeing", "A gentle 45-minute walk with Student Services staff.", 12, "01:00", "02:00", "Meet at Preston campus reception", 25],
    ["EV-6", "Résumé clinic", "Careers", "One-to-one résumé feedback in 15-minute slots.", 15, "03:00", "06:00", "Preston campus, Library and Learning Hub", 20],
  ];
  for (const [id, title, cat, desc, days, s, e, loc, cap] of events) {
    await db.query(`insert into portal_events values ($1,$2,$3,$4,$5,$6,$7,$8)`, [id, title, cat, desc, at(days, s), at(days, e), loc, cap]);
  }
  await db.query(`insert into event_rsvps(user_id, event_id) values ('u-stu','EV-2')`);

  // Databases seeded before this workflow existed get it here.
  for (const w of WORKFLOWS.filter((x) => x.id === "registry.unit_withdrawal")) {
    await db.query(`insert into workflow_definitions(id, name, description, trigger_event, automation_level, owner_department, steps, updated_by) values ($1,$2,$3,$4,$5,$6,$7,'seed') on conflict (id) do nothing`,
      [w.id, w.name, w.description, w.trigger_event, w.automation_level, w.owner_department, JSON.stringify(w.steps)]);
  }
  return true;
}
