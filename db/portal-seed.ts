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

/**
 * Second part of the portal seed (db/migrations/0003_my_mihe_v2.sql): the content of the Base44
 * My MIHE design, stored in real tables. Runs once, for new and older databases alike.
 */
export async function seedPortalV2(db: Queryable, now = Date.now()) {
  const done = await db.query<{ n: number }>(`select count(*)::int n from communities`);
  if (done.rows[0].n > 0) return false;
  const student = await db.query<{ id: string }>(`select id from students where id = $1`, [DEMO_STUDENT]);
  if (!student.rows.length) return false;
  const d = (days: number, hours = 0) => new Date(now + days * DAY + hours * 3600000).toISOString();
  const ymd = (days: number) => new Date(now + days * DAY).toISOString().slice(0, 10);

  await db.query(
    `insert into student_profiles(student_id, preferred_name, date_of_birth, mobile, address, visa_type, visa_expiry, emergency_name, emergency_relation, emergency_phone, attendance_pct, starred_links)
     values ($1,'Alex','2004-05-12','0400 000 000','Synthetic address, Preston VIC 3072','Student visa (subclass 500)',$2,'Jordan Smith','Parent','0400 000 001',86,'{timetable,fees}')
     on conflict (student_id) do nothing`, [DEMO_STUDENT, ymd(250)]);

  // Richer task detail for the action centre and the re-enrolment pathway.
  const taskMeta: [string, string, boolean, string | null, number | null, string | null][] = [
    ["ST-1", "Compliance", true, "Re-enrolment for Trimester 1, 2027", 1, "/me/details?section=policies"],
    ["ST-2", "Enrolment", false, "Re-enrolment for Trimester 1, 2027", 2, "/me/details?section=contacts"],
    ["ST-3", "Study", false, null, null, null],
    ["ST-4", "Study", false, null, null, null],
    ["ST-5", "Admin", false, null, null, null],
  ];
  for (const [id, category, important, pathway, step, cta] of taskMeta) {
    await db.query(`update student_tasks set category = $2, important = $3, pathway = $4, step = $5, cta_path = $6 where id = $1`, [id, category, important, pathway, step, cta]);
  }
  await db.query(`insert into student_tasks(id, student_id, title, detail, source, category, important, action_label, cta_path, due_at) values
    ('ST-6',$1,'Send more information for your special consideration request','Student Administration needs a medical certificate for the ICT202 project milestone.','Student Administration','Forms',true,'Open request','/me/forms',$2),
    ('ST-7',$1,'Book a course advice session','Your Trimester 1, 2027 plan has two elective options. A 20 minute chat can settle it.','Course advice','Enrolment',false,'Book a time','/me/services',$3)
    on conflict (id) do nothing`, [DEMO_STUDENT, d(4), d(9)]);

  // Other students' seats, so capacities look real. EV-3 is full to show the waitlist.
  for (const [id, n] of [["EV-1", 182], ["EV-2", 31], ["EV-3", 30], ["EV-4", 22], ["EV-5", 9], ["EV-6", 17]] as const) {
    await db.query(`update portal_events set base_going = $2 where id = $1`, [id, n]);
  }
  for (const [id, n] of [["ICT201-LEC", 96], ["ICT201-TA", 24], ["ICT201-TB", 18], ["ICT202-LEC", 101], ["ICT202-TA", 26], ["ICT202-TB", 21], ["ICT203-LEC", 88], ["ICT203-LA", 20], ["ICT203-LB", 23], ["BUS210-WS", 31]] as const) {
    await db.query(`update class_activities set base_taken = $2 where id = $1`, [id, n]);
  }

  const communities: [string, string, string, string, number, boolean][] = [
    ["CM-1", "Computing Society", "Projects, hack nights and study groups for IT students.", "Course", 214, true],
    ["CM-2", "International Students at MIHE", "Peer support, visa questions and social events.", "Support", 168, true],
    ["CM-3", "Preston Study Buddies", "Find a study partner for your units this trimester.", "Study", 96, true],
    ["CM-4", "Student Association", "Events, advocacy and clubs across both campuses.", "Community", 412, false],
    ["CM-5", "Women in Tech at MIHE", "Mentoring, talks and a supportive network.", "Course", 74, false],
  ];
  for (const [id, name, desc, cat, members, joined] of communities) {
    await db.query(`insert into communities values ($1,$2,$3,$4,$5)`, [id, name, desc, cat, members]);
    if (joined) await db.query(`insert into community_members(user_id, community_id, joined_at, last_read_at) values ('u-stu',$1,$2,$3)`, [id, d(-60), d(-4)]);
  }
  const posts: [string, string, string, string, number, number, number][] = [
    ["CP-1", "CM-1", "Priya N.", "Hack night is on Thursday. Bring a half-finished project, not a polished one. Beginners very welcome.", -1, 12, 4],
    ["CP-2", "CM-1", "Sam T.", "Sharing my notes for the ICT201 SQL report. Worked examples on pages 4 and 5.", -2, 21, 7],
    ["CP-3", "CM-2", "Mina K.", "The visa renewal info session is next Tuesday. The support team will answer questions afterwards.", -5, 8, 2],
    ["CP-4", "CM-3", "Alex S.", "Looking for someone to review ICT203 subnetting with on Thursday afternoon.", -3, 3, 5],
    ["CP-5", "CM-1", "Jordan L.", "Anyone up for a mock interview swap before the careers fair?", -3.5, 6, 3],
    ["CP-6", "CM-4", "Student Association", "Club sign-ups close Friday. Start your own club with five members.", -2, 15, 1],
  ];
  for (const [id, cm, author, body, days, reactions, comments] of posts) {
    await db.query(`insert into community_posts(id, community_id, author_user_id, author_label, body, base_reactions, comments, created_at) values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [id, cm, author === "Alex S." ? "u-stu" : null, author, body, reactions, comments, d(days)]);
  }

  const docs: [string, string, string, boolean, number][] = [
    ["DOC-1", "Enrolment confirmation: Trimester 3, 2026", "Enrolment", true, -40],
    ["DOC-2", "Unofficial academic transcript", "Transcript", false, -45],
    ["DOC-3", "Statement of account: December", "Fees", true, -12],
    ["DOC-4", "Overseas Student Health Cover certificate", "International", true, -180],
  ];
  for (const [id, title, type, official, days] of docs) {
    await db.query(`insert into student_documents values ($1,$2,$3,$4,$5,$6)`, [id, DEMO_STUDENT, title, type, official, d(days)]);
  }
  await db.query(`insert into receipts values
    ('RC-1',$1,'RCPT-000184','BPAY',185000,'Tuition: Trimester 3, 2026 (instalment 1)',$2),
    ('RC-2',$1,'RCPT-000121','Card',185000,'Tuition: Trimester 2, 2026 (instalment 2)',$3)`, [DEMO_STUDENT, d(-59), d(-140)]);

  const spaces: [string, string, string, number, number, boolean, boolean, boolean][] = [
    ["SS-1", "Library quiet study", "Preston", 40, 22, true, false, true],
    ["SS-2", "Library group room 2", "Preston", 8, 8, false, true, true],
    ["SS-3", "Level 2 collaboration hub", "Preston", 60, 27, false, true, false],
    ["SS-4", "City campus study zone", "City", 30, 9, true, true, true],
    ["SS-5", "Computer lab P3.11", "Preston", 24, 4, true, true, true],
    ["SS-6", "Student lounge", "City", 45, 38, false, false, false],
  ];
  for (const s of spaces) await db.query(`insert into study_spaces values ($1,$2,$3,$4,$5,$6,$7,$8)`, s);

  const convs: [string, string, string, [boolean, string, number, boolean][]][] = [
    ["CV-1", "Course advice", "Student HQ", [[false, "Hi Alex, I've reviewed your planned units for Trimester 1, 2027.", -2, true], [false, "Happy to look at your plan whenever you're ready.", -1.99, false]]],
    ["CV-2", "ICT201 teaching team", "Unit", [[false, "The SQL report rubric is in the Assessment folder now.", -1, true], [true, "Thanks, I'll check it before Wednesday.", -0.95, true]]],
    ["CV-3", "International student support", "Support", [[false, "Your visa reminder is set for 90 days before expiry.", -4, true]]],
    ["CV-4", "Library", "Service", [[false, "Group rooms can be booked 7 days ahead.", -9, true]]],
  ];
  for (const [id, name, role, msgs] of convs) {
    await db.query(`insert into conversations values ($1,$2,$3,$4)`, [id, DEMO_STUDENT, name, role]);
    for (const [mine, body, days, read] of msgs) {
      await db.query(`insert into conversation_messages(conversation_id, from_student, body, created_at, read_at) values ($1,$2,$3,$4,$5)`, [id, mine, body, d(days), read ? d(days) : null]);
    }
  }

  const notes: [string, string, number, boolean][] = [
    ["ICT201 Assignment 2 is due in 4 days", "ICT201 Database Systems · 25% weighting", -0.5, false],
    ["The Student Agreement needs your acceptance", "Required before you can enrol for Trimester 1, 2027.", -1, false],
    ["More information needed", "Special consideration request: attach a medical certificate.", -3, false],
    ["New announcement in ICT202", "The project brief has been updated.", -2, false],
    ["Instalment due soon", "A$3,700.00 · Tuition, Trimester 1, 2027", -5, true],
    ["RSVP confirmed", "Exam preparation workshop", -6, true],
  ];
  for (const [title, body, days, read] of notes) {
    await db.query(`insert into notifications(recipient_id, channel, title, body, read_at, created_at) values ('u-stu','in_app',$1,$2,$3,$4)`, [title, body, read ? d(days) : null, d(days)]);
  }

  // Two requests made through forms, shown in "My requests" with their history.
  const forms: [string, string, string, string, string, number, [string, number][]][] = [
    ["Special consideration", "academic", "awaiting_student", "Special consideration: ICT202 project milestone", "I was unwell for three days before the milestone.", -7,
      [["Assigned to an assessor.", -5], ["Please attach a medical certificate covering the days you were unwell.", -3]]],
    ["Enrolment support", "enrolment", "in_progress", "Enrolment support: elective choice for Trimester 1, 2027", "Which elective fits my plan best?", -12,
      [["Checking your study plan against prerequisites.", -11]]],
  ];
  for (const [, cat, status, subject, desc, days, history] of forms) {
    const team = (await db.query<{ team: string }>(`select team from service_categories where id = $1`, [cat])).rows[0]?.team ?? "Student Success";
    const c = (await db.query<{ id: string }>(`insert into cases(student_id, category_id, subject, description, status, assigned_team, created_by, due_at, created_at)
       values ($1,$2,$3,$4,$5,$6,'u-stu',$7,$8) returning id`, [DEMO_STUDENT, cat, subject, desc, status, team, d(days + 5), d(days)])).rows[0];
    for (const [body, when] of history) await db.query(`insert into case_notes(case_id, body, internal, created_at) values ($1,$2,false,$3)`, [c.id, body, d(when)]);
  }
  return true;
}
