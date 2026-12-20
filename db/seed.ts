/**
 * Synthetic demonstration data for MIHE ONE.
 *
 * Every person, student, agency and amount here is fictional and generated deterministically.
 * No real MIHE records are used. The UI labels all of it as demonstration data.
 */
import type { PGlite } from "@electric-sql/pglite";
import { WORKFLOWS } from "./workflows";
import { seedPortal, seedPortalV2 } from "./portal-seed";
import { publishEvent, type Queryable } from "@/lib/workflow/engine";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ["Aarav", "Mei", "Liam", "Priya", "Omar", "Sofia", "Hiroshi", "Amara", "Diego", "Chloe", "Rahul", "Linh", "Noah", "Fatima", "Ethan", "Ananya", "Lucas", "Zara", "Minh", "Isla", "Arjun", "Yuki", "Mateo", "Leila", "Kai", "Nadia", "Ravi", "Ava", "Tariq", "Grace", "Sanjay", "Hana", "Felix", "Amelia", "Ibrahim", "Ruby", "Kenji", "Maya", "Samir", "Olivia"];
const LAST = ["Sharma", "Chen", "Nguyen", "Patel", "Hassan", "Garcia", "Tanaka", "Okafor", "Silva", "Martin", "Singh", "Tran", "Wilson", "Rahman", "Brown", "Iyer", "Costa", "Ali", "Pham", "Taylor", "Kumar", "Sato", "Lopez", "Haddad", "Lee", "Karim", "Das", "Smith", "Aziz", "Walker"];

export const DEMO_USERS = [
  { id: "u-ceo", full_name: "Dr Helena Brooks", role: "executive", title: "Chief Executive Officer", department_id: "executive" },
  { id: "u-ops", full_name: "Marcus Reid", role: "operations_manager", title: "Campus Operations Manager", department_id: "campus" },
  { id: "u-adm", full_name: "Sana Qureshi", role: "admissions_officer", title: "Admissions Officer", department_id: "admissions" },
  { id: "u-ssa", full_name: "Tom Alvarez", role: "student_success", title: "Student Success Adviser", department_id: "student-success" },
  { id: "u-ssa2", full_name: "Ngozi Eze", role: "student_success", title: "Student Success Adviser", department_id: "student-success" },
  { id: "u-fin", full_name: "Priscilla Wong", role: "finance_officer", title: "Finance Officer", department_id: "finance" },
  { id: "u-fin2", full_name: "David Kerr", role: "finance_officer", title: "Finance Manager", department_id: "finance" },
  { id: "u-cmp", full_name: "Anita Rao", role: "compliance_officer", title: "Compliance & Quality Manager", department_id: "governance" },
  { id: "u-lec", full_name: "Dr Samuel Osei", role: "lecturer", title: "Lecturer, Information Technology", department_id: "academic" },
  { id: "u-itf", full_name: "Jordan Pike", role: "it_facilities", title: "IT & Facilities Coordinator", department_id: "campus" },
  { id: "u-sys", full_name: "Elena Petrova", role: "system_admin", title: "Systems Administrator", department_id: "it" },
  { id: "u-stu", full_name: "Alex Smith", role: "student", title: "Student, Bachelor of Information Technology", department_id: null, student_id: "MIHE-260041" },
] as const;

export async function seed(db: PGlite) {
  const r = rng(20261220);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(r() * arr.length)];
  const daysAgo = (d: number) => new Date(Date.now() - d * 86400000).toISOString();
  const dateIn = (d: number) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);

  await db.transaction(async (t) => {
    const q: Queryable = t;
    await t.exec(`
      insert into campuses values
        ('preston','Preston campus','Synthetic address, Preston VIC',420),
        ('city','City campus','Synthetic address, Melbourne VIC',300);
      insert into departments values
        ('executive','Executive Office','command'),('admissions','Admissions & Marketing','growth'),
        ('academic','Academic Office','academic'),('student-services','Student Services','connect'),
        ('student-success','Student Success','connect'),('finance','Finance','corporate'),
        ('campus','Campus & Facilities','campus'),('it','Information Technology','campus'),
        ('governance','Governance, Compliance & Quality','governance');
      insert into rooms values
        ('pr-101','preston','Room 101',40,'classroom'),('pr-102','preston','Room 102',40,'classroom'),
        ('pr-201','preston','Computer Lab 201',30,'lab'),('pr-lib','preston','Library & Learning Hub',60,'library'),
        ('ct-301','city','Room 301',35,'classroom'),('ct-302','city','Room 302',35,'classroom'),('ct-lab','city','Computer Lab 3A',28,'lab');
      insert into programmes values
        ('bit','BIT','Bachelor of Information Technology','Bachelor',24),
        ('bbus','BBUS','Bachelor of Business','Bachelor',24),
        ('mit','MIT','Master of Information Technology','Master',16),
        ('dbus','DBUS','Diploma of Business','Diploma',8);
      insert into service_categories values
        ('enrolment','Enrolment & course changes','Registry',48,false),
        ('fees','Fees & payments','Finance',48,false),
        ('it','IT & account access','IT & Facilities',24,false),
        ('academic','Academic advice','Student Success',72,false),
        ('documents','Letters & documents','Registry',48,false),
        ('wellbeing','Wellbeing & personal support','Student Success',24,true),
        ('complaint','Complaint or appeal','Governance',120,true);
      insert into integrations values
        ('moodle','Moodle LMS','mock',true, now()),
        ('sis','Student information system','mock',true, now()),
        ('accounting','Accounting system','mock',true, now()),
        ('email','Email provider','mock',true, now()),
        ('prisms','PRISMS (CoE) — manual process','mock',true, now());
    `);

    for (const u of DEMO_USERS) {
      await t.query(`insert into users(id, full_name, email, role, title, department_id, campus_id, student_id) values ($1,$2,$3,$4,$5,$6,'preston',$7)`, [
        u.id, u.full_name, `${u.id.slice(2)}@demo.mihe.invalid`, u.role, u.title, u.department_id, "student_id" in u ? u.student_id : null,
      ]);
    }

    const agencies = [
      ["ag-01", "Lotus Pathways Education", "India", "approved"], ["ag-02", "Southern Cross Study Link", "Nepal", "approved"],
      ["ag-03", "Mekong Futures Consulting", "Vietnam", "approved"], ["ag-04", "Andes Global Learning", "Colombia", "approved"],
      ["ag-05", "Pearl Coast Advisers", "Sri Lanka", "under_review"], ["ag-06", "Harbour Bridge Education", "Philippines", "approved"],
      ["ag-07", "Silk Road Scholars", "Pakistan", "suspended"], ["ag-08", "Kilimanjaro Study Partners", "Kenya", "prospective"],
    ] as const;
    for (const [i, a] of agencies.entries()) {
      await t.query(`insert into agencies values ($1,$2,$3,$4,$5,$6)`, [a[0], a[1], a[2], a[3], a[3] === "approved" ? dateIn(40 + i * 45) : null, dateIn(10 + i * 20)]);
    }

    const programmes = ["bit", "bit", "bbus", "bbus", "mit", "dbus"];
    const totals: Record<string, number> = { bit: 24, bbus: 24, mit: 16, dbus: 8 };
    for (let i = 0; i < 386; i++) {
      const id = i === 40 ? "MIHE-260041" : `MIHE-26${String(i + 1).padStart(4, "0")}`;
      const name = i === 40 ? "Alex Smith" : `${pick(FIRST)} ${pick(LAST)}`;
      const prog = i === 40 ? "bit" : pick(programmes);
      const done = i === 40 ? 15 : Math.floor(r() * totals[prog]);
      const roll = r();
      const standing = i === 40 ? "satisfactory" : roll < 0.08 ? "at_risk" : roll < 0.2 ? "monitoring" : "satisfactory";
      const status = i === 40 ? "active" : r() < 0.03 ? "on_leave" : "active";
      await t.query(
        `insert into students values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [id, name, `${name.toLowerCase().replace(/[^a-z]/g, ".")}.${i}@student.demo.mihe.invalid`, prog, r() < 0.6 ? "preston" : "city",
          i === 40 ? "ag-01" : r() < 0.8 ? pick(agencies.filter((a) => a[3] === "approved"))[0] : null, r() < 0.5 ? "u-ssa" : "u-ssa2", status, standing, done,
          daysAgo(30 + Math.floor(r() * 900)).slice(0, 10), r() < 0.85],
      );
      const fee = prog === "mit" ? 1650000 : prog === "dbus" ? 990000 : 1480000;
      const paidRatio = r() < 0.82 ? 1 : r() < 0.5 ? 0.5 : 0;
      await t.query(`insert into invoices values ($1,$2,'Tuition — Trimester 3, 2026',$3,$4,$5, now() - interval '50 days')`, [
        `INV-${id.slice(5)}-T3`, id, fee / 2, Math.round((fee / 2) * paidRatio), dateIn(paidRatio === 1 ? -20 : Math.floor(r() * 30) - 15),
      ]);
    }

    const stages = ["received", "documents", "assessment", "offer", "accepted", "enrolled", "declined", "withdrawn"] as const;
    const weights = [14, 18, 16, 20, 12, 38, 6, 4];
    let n = 0;
    for (const [si, stage] of stages.entries()) {
      for (let k = 0; k < weights[si]; k++) {
        n++;
        const ageMonths = stage === "enrolled" ? Math.floor(r() * 6) : Math.floor(r() * 2);
        await t.query(`insert into applications values ($1,$2,$3,$4,$5,$6)`, [
          `APP-${String(n).padStart(4, "0")}`, `${pick(FIRST)} ${pick(LAST)}`, pick(programmes), r() < 0.75 ? pick(agencies)[0] : null, stage, daysAgo(ageMonths * 30 + Math.floor(r() * 28)),
        ]);
      }
    }

    const assetDefs = [
      ["AS-PR101-PJ", "pr-101", "Ceiling projector", "AV"], ["AS-PR102-PJ", "pr-102", "Ceiling projector", "AV"],
      ["AS-PR201-SW", "pr-201", "Network switch", "IT"], ["AS-PR201-AC", "pr-201", "Air conditioner", "HVAC"],
      ["AS-PRLIB-PR", "pr-lib", "Multifunction printer", "IT"], ["AS-CT301-PJ", "ct-301", "Interactive display", "AV"],
      ["AS-CT302-PJ", "ct-302", "Ceiling projector", "AV"], ["AS-CTLAB-AC", "ct-lab", "Air conditioner", "HVAC"],
    ];
    for (const a of assetDefs) await t.query(`insert into assets values ($1,$2,$3,$4,'operational')`, a);

    await t.query(`insert into obligations values
      ('OB-01','Evidence of governing-body consideration of the independent review and responsive actions','CRICOS registration conditions (verify against current TEQSA correspondence)','u-cmp',$1,'in_progress',2,'Deadline as published in the conditions: 31 March 2027.'),
      ('OB-02','Annual education agent performance review — all approved agencies','ESOS National Code 2018, Standard 4','u-cmp',$2,'open',0,null),
      ('OB-03','Campus enrolment capacity check against approved capacity','Registration conditions / approved delivery sites','u-ops',$3,'open',1,null),
      ('OB-04','Critical incident policy annual review','National Code 2018, Standard 6','u-cmp',$4,'open',0,null),
      ('OB-05','Student complaints and appeals data to Academic Board','HESF 2021, Domain 6 (governance)','u-cmp',$5,'evidence_submitted',4,null),
      ('OB-06','Automated decision register review (Privacy Act transparency, from 10 Dec 2026)','Privacy Act 1988 (as amended 2024)','u-sys',$6,'open',0,'Check which automations significantly affect individuals.')`,
      ["2027-03-31", dateIn(12), dateIn(25), dateIn(48), dateIn(-3), dateIn(18)]);

    await t.query(`insert into risks values
      ('RK-01','Education agent misconduct affecting student outcomes','Recruitment',3,4,'u-cmp','Due diligence, referee checks, annual performance reviews, corrective action register','treating',$1),
      ('RK-02','Breach of approved campus enrolment capacity','Regulatory',2,5,'u-ops','Capacity controls before enrolment confirmation; weekly report','treating',$1),
      ('RK-03','Cyber incident affecting student records','Technology',3,5,'u-sys','MFA, Essential Eight uplift, tested backups','treating',$1),
      ('RK-04','Students disengaging without timely support','Student experience',3,3,'u-ssa','Early alerts and adviser outreach (human-reviewed)','treating',$1),
      ('RK-05','Single point of failure in fee reconciliation','Finance',2,3,'u-fin2','Maker-checker, documented procedures','open',$1)`, [dateIn(-14)]);

    for (const w of WORKFLOWS) {
      await t.query(`insert into workflow_definitions(id, name, description, trigger_event, automation_level, owner_department, steps, updated_by) values ($1,$2,$3,$4,$5,$6,$7,'seed')`, [
        w.id, w.name, w.description, w.trigger_event, w.automation_level, w.owner_department, JSON.stringify(w.steps),
      ]);
    }

    await t.query(`insert into automated_decisions values
      ('AD-01','Service request routing','connect.case_triage','Case category and priority selected by the student','Rules only, no AI','Staff can re-route any case',false),
      ('AD-02','Refund approval routing','finance.refund_approval','Refund amount, student fee account','Rules only, no AI','A finance approver other than the requester decides every refund',true),
      ('AD-03','Academic alert follow-up','success.academic_alert','Lecturer concern, adviser assignment','Rules only, no AI','Adviser reviews data and circumstances before any contact; no automatic penalties',true)`);

    // Alex Smith's longitudinal record (the Student 360 showcase).
    const alexActs = [
      ["Admissions", "Enquiry received via Lotus Pathways Education", 640], ["Admissions", "Application submitted", 610], ["Admissions", "Offer accepted", 590],
      ["Registry", "Enrolment confirmed — Bachelor of Information Technology", 580], ["Finance", "Tuition payment received and reconciled", 52],
      ["Student Success", "Adviser appointment completed — follow-up recorded", 20], ["Registry", "Enrolment confirmed for Trimester 3 units", 12],
    ] as const;
    for (const [src, title, d] of alexActs) await t.query(`insert into activities(subject_type, subject_id, source, title, occurred_at) values ('student','MIHE-260041',$1,$2,$3)`, [src, title, daysAgo(d)]);
    await t.query(`insert into support_interventions(student_id, kind, summary, confidential, created_by, created_at) values
      ('MIHE-260041','Academic skills','Referred to academic writing workshop for ICT201 report.',false,'u-ssa',$1),
      ('MIHE-260041','Wellbeing','Confidential: discussed accommodation stress; referred to counselling partner. Follow-up booked.',true,'u-ssa',$2)`, [daysAgo(40), daysAgo(18)]);

    // Run real workflows to produce realistic history (cases, tasks, approvals, executions).
    const students = (await t.query<{ id: string; full_name: string; adviser_id: string }>(`select id, full_name, adviser_id from students order by id limit 60`)).rows;
    const cats = (await t.query<{ id: string; name: string; team: string; sla_hours: number }>(`select * from service_categories`)).rows;
    const subjects: Record<string, string[]> = {
      enrolment: ["Change to part-time study load", "Add an elective unit", "Enrolment variation for Trimester 1"],
      fees: ["Payment plan request", "Invoice shows wrong amount", "Receipt needed for sponsor"],
      it: ["Cannot log in to Moodle", "MFA reset needed", "Wi-Fi not working in Lab 201"],
      academic: ["Advice on course progression", "Special consideration for assignment", "Credit transfer question"],
      documents: ["Enrolment letter for visa", "Academic transcript request", "Letter for bank"],
      wellbeing: ["Feeling overwhelmed with workload", "Accommodation issue"],
      complaint: ["Complaint about assessment feedback"],
    };
    for (let i = 0; i < 34; i++) {
      const s = i === 0 ? students.find((x) => x.id === "MIHE-260041")! : pick(students);
      const cat = i === 0 ? cats.find((c) => c.id === "documents")! : pick(cats);
      const subject = pick(subjects[cat.id]);
      const priority = r() < 0.1 ? "urgent" : r() < 0.3 ? "high" : "normal";
      const age = Math.floor(r() * 9 * 24); // hours
      const status = age > 120 ? (r() < 0.7 ? "resolved" : "in_progress") : age > 24 ? pick(["in_progress", "new", "awaiting_student"]) : "new";
      const c = (await t.query<{ id: string; number: string }>(
        `insert into cases(student_id, category_id, subject, description, priority, status, assigned_team, created_by, due_at, created_at, resolved_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8, now() - make_interval(hours => $9) + make_interval(hours => $10), now() - make_interval(hours => $9), $11) returning id, number`,
        [s.id, cat.id, subject, `${subject}. (Synthetic demonstration case.)`, priority, status, cat.team, s.id === "MIHE-260041" ? "u-stu" : null, age, cat.sla_hours,
          status === "resolved" ? new Date(Date.now() - age * 3600000 + cat.sla_hours * 3600000 * (r() < 0.9 ? 0.6 : 1.3)).toISOString() : null],
      )).rows[0];
      await publishEvent(q, {
        type: "case.created", idempotencyKey: `seed-case-${c.id}`,
        payload: { subject_type: "case", subject_id: c.id, case_number: c.number, subject, category: cat.name, team: cat.team, sla_hours: cat.sla_hours, priority, student_name: s.full_name, student_user_id: s.id === "MIHE-260041" ? "u-stu" : "" },
      });
      if (status === "resolved") await t.query(`update tasks set status = 'done', completed_at = now() where subject_id = $1`, [c.id]);
    }

    for (const s of students.filter((_, i) => i % 9 === 3).slice(0, 5)) {
      await publishEvent(q, {
        type: "academic.alert.created", idempotencyKey: `seed-alert-${s.id}`,
        payload: { subject_type: "student", subject_id: s.id, student_name: s.full_name, adviser_id: s.adviser_id, raised_by_name: "Dr Samuel Osei", concern: "Missed two consecutive ICT202 workshops and the first assessment checkpoint." },
      });
    }

    const refunds = [[students[5], 250000, "Course withdrawal within the refund period", "u-fin"], [students[11], 48000, "Duplicate payment of enrolment fee", "u-fin2"]] as const;
    for (const [s, amt, reason, by] of refunds) {
      await publishEvent(q, {
        type: "refund.requested", idempotencyKey: `seed-refund-${s.id}`,
        payload: { subject_type: "student", subject_id: s.id, student_name: s.full_name, student_user_id: "", amount_cents: amt, amount_display: `A$${(amt / 100).toLocaleString("en-AU", { minimumFractionDigits: 2 })}`, reason, requested_by: by },
      });
    }

    await publishEvent(q, {
      type: "asset.fault.reported", idempotencyKey: "seed-fault-pr101",
      payload: { subject_type: "asset", subject_id: "AS-PR101-PJ", asset_id: "AS-PR101-PJ", asset_name: "Ceiling projector", room_name: "Room 101 (Preston)", reported_by_name: "Alex Smith", description: "Projector flickers and turns off after a few minutes." },
    });

    // One historical onboarding run that failed while Moodle was down, so the failure queue is visible.
    await t.query(`update integrations set healthy = false where id = 'moodle'`);
    const app = (await t.query<{ id: string; applicant_name: string }>(`select id, applicant_name from applications where stage = 'accepted' order by id limit 1`)).rows[0];
    await t.query(`update applications set stage = 'enrolled' where id = $1`, [app.id]);
    await publishEvent(q, {
      type: "enrolment.confirmed", idempotencyKey: `seed-enrol-${app.id}`,
      payload: { subject_type: "application", subject_id: app.id, applicant_name: app.applicant_name, applicant_email: "applicant@demo.mihe.invalid", programme_code: "BIT" },
    });
    await t.query(`update integrations set healthy = true where id = 'moodle'`);

    await t.query(`insert into tasks(title, team, assignee_id, priority, due_at, source) values
      ('Prepare weekly management briefing','Executive Office','u-ceo','normal', now() + interval '2 days','manual'),
      ('Review Pearl Coast Advisers due diligence file','Governance','u-cmp','high', now() + interval '3 days','manual'),
      ('Confirm Trimester 1 timetable room allocation','Campus','u-ops','normal', now() - interval '1 day','manual')`);
    await t.query(`insert into approvals(kind, title, detail, amount_cents, required_permission, requested_by) values
      ('procurement','Purchase 12 replacement lab monitors','Quote attached from preferred supplier (synthetic).',540000,'approvals.general','u-itf'),
      ('agent','Approve agency: Pearl Coast Advisers','Referee checks complete; due diligence file ready for decision.',null,'approvals.general','u-cmp')`);
    await t.query(`insert into audit_log(actor_label, action, detail) values ('System','demo.seeded', '{"note":"Synthetic demonstration data loaded"}')`);
    await seedPortal(t);
    await seedPortalV2(t);
  });
}
