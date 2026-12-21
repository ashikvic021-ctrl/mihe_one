import "server-only";
import { one, rows, tx } from "@/lib/db";
import { audit, publishEvent } from "@/lib/workflow/engine";
import type { SessionUser } from "@/lib/auth/session";
import { gpaOf, overlaps, withdrawalTiming } from "@/lib/portal-rules";

/**
 * My MIHE student portal. Every function works on the signed-in student's own record only:
 * the student id always comes from the session, never from the request.
 */
function own(user: SessionUser): string {
  if (user.role !== "student" || !user.student_id) throw new Error("Only students can use My MIHE.");
  return user.student_id;
}

export type Period = { id: string; label: string; starts_on: string; census_on: string; last_withdraw_on: string; ends_on: string };
export type PlanUnit = { unit_code: string; name: string; core: boolean; credit_points: number; prerequisites: string[]; period_id: string; period_label: string; status: string; mark: number | null; grade: string | null };
export type Activity = { id: string; unit_code: string; unit_name: string; kind: string; weekday: number; starts: string; ends: string; room: string; campus: string; capacity: number; taken: number; mine: boolean };
export type Assessment = { id: string; unit_code: string; title: string; weight: number; due_at: string; mark: number | null };
export type StudentTask = { id: string; title: string; detail: string; source: string; mandatory: boolean; blocks_enrolment: boolean; action_label: string | null; action_kind: string | null; due_at: string | null; completed_at: string | null };
export type Announcement = { id: string; title: string; body: string; source: string; pinned: boolean; important: boolean; published_at: string; read: boolean };
export type PortalEvent = { id: string; title: string; category: string; description: string; starts_at: string; ends_at: string; location: string; capacity: number; going: number; mine: boolean; waitlisted: boolean };
export type Invoice = { id: string; description: string; amount_cents: number; paid_cents: number; due_on: string };
export type Hold = { id: string; reason: string; blocks: string; how_to_clear: string };

export async function currentPeriod(): Promise<Period | null> {
  return one<Period>(`select id, label, starts_on::text, census_on::text, last_withdraw_on::text, ends_on::text from study_periods
                       where starts_on <= current_date and ends_on >= current_date order by starts_on limit 1`);
}

export async function nextPeriod(after: Period | null): Promise<Period | null> {
  return one<Period>(`select id, label, starts_on::text, census_on::text, last_withdraw_on::text, ends_on::text from study_periods
                       where starts_on > $1::date order by starts_on limit 1`, [after?.ends_on ?? new Date().toISOString().slice(0, 10)]);
}

/** Everything the dashboard and the portal pages need, in one round of queries. */
export async function getPortal(user: SessionUser) {
  const sid = own(user);
  const student = await one<{ id: string; full_name: string; email: string; programme: string; programme_code: string; programme_id: string; campus: string; academic_standing: string; status: string; international: boolean; total_units: number; commenced_on: string }>(
    `select s.id, s.full_name, s.email, p.name programme, p.code programme_code, p.id programme_id, c.name campus, s.academic_standing, s.status, s.international, p.total_units, s.commenced_on::text
       from students s join programmes p on p.id = s.programme_id join campuses c on c.id = s.campus_id where s.id = $1`, [sid]);
  if (!student) throw new Error("Student record not found.");
  const period = await currentPeriod();
  const next = await nextPeriod(period);

  const [plan, activities, assessments, tasks, announcements, events, invoices, holds, cases, checkins] = await Promise.all([
    rows<PlanUnit>(`select e.unit_code, u.name, u.core, u.credit_points, u.prerequisites, e.period_id, sp.label period_label, e.status, e.mark, e.grade
                      from enrolments e join units u on u.code = e.unit_code join study_periods sp on sp.id = e.period_id
                     where e.student_id = $1 order by sp.starts_on, e.unit_code`, [sid]),
    rows<Activity>(`select a.id, a.unit_code, u.name unit_name, a.kind, a.weekday, to_char(a.starts,'HH24:MI') starts, to_char(a.ends,'HH24:MI') ends, a.room, c.name campus, a.capacity,
                           a.base_taken + (select count(*)::int from class_registrations r where r.activity_id = a.id) taken,
                           exists(select 1 from class_registrations r where r.activity_id = a.id and r.student_id = $1) mine
                      from class_activities a join units u on u.code = a.unit_code join campuses c on c.id = a.campus_id
                     where a.period_id = $2 and a.unit_code in (select unit_code from enrolments where student_id = $1 and period_id = $2 and status = 'enrolled')
                     order by a.weekday, a.starts`, [sid, period?.id ?? ""]),
    rows<Assessment>(`select a.id, a.unit_code, a.title, a.weight, a.due_at, r.mark from assessments a
                        left join assessment_results r on r.assessment_id = a.id and r.student_id = $1
                       where a.period_id = $2 and a.unit_code in (select unit_code from enrolments where student_id = $1 and period_id = $2 and status = 'enrolled')
                       order by a.due_at`, [sid, period?.id ?? ""]),
    rows<StudentTask>(`select id, title, detail, source, mandatory, blocks_enrolment, action_label, action_kind, due_at, completed_at from student_tasks
                        where student_id = $1 order by completed_at nulls first, mandatory desc, due_at nulls last`, [sid]),
    rows<Announcement>(`select a.id, a.title, a.body, a.source, a.pinned, a.important, a.published_at,
                               exists(select 1 from announcement_reads r where r.announcement_id = a.id and r.user_id = $1) read
                          from announcements a where a.programme_id is null or a.programme_id = $2 order by a.pinned desc, a.published_at desc`, [user.id, student.programme_id]),
    rows<PortalEvent>(`select e.id, e.title, e.category, e.description, e.starts_at, e.ends_at, e.location, e.capacity,
                              e.base_going + (select count(*)::int from event_rsvps r where r.event_id = e.id and not r.waitlisted) going,
                              exists(select 1 from event_rsvps r where r.event_id = e.id and r.user_id = $1) mine,
                              exists(select 1 from event_rsvps r where r.event_id = e.id and r.user_id = $1 and r.waitlisted) waitlisted
                         from portal_events e where e.ends_at >= now() order by e.starts_at`, [user.id]),
    rows<Invoice>(`select id, description, amount_cents::int, paid_cents::int, due_on::text from invoices where student_id = $1 order by due_on`, [sid]),
    rows<Hold>(`select id, reason, blocks, how_to_clear from holds where student_id = $1 and cleared_at is null`, [sid]),
    rows<{ id: string; number: string; subject: string; status: string; created_at: string }>(
      `select id, number, subject, status, created_at from cases where student_id = $1 order by created_at desc`, [sid]),
    rows<{ mood: number; created_at: string }>(`select mood, created_at from wellbeing_checkins where student_id = $1 order by created_at desc limit 5`, [sid]),
  ]);

  const passed = plan.filter((p) => p.status === "passed");
  const completedByPeriod = new Map<string, { label: string; grades: string[] }>();
  for (const p of passed) {
    const entry = completedByPeriod.get(p.period_id) ?? { label: p.period_label, grades: [] };
    entry.grades.push(p.grade ?? "");
    completedByPeriod.set(p.period_id, entry);
  }
  const gpaHistory = [...completedByPeriod.values()].map((v) => ({ label: v.label.replace("Trimester ", "T").replace(", ", " "), value: gpaOf(v.grades) }));
  const balance = invoices.reduce((n, i) => n + i.amount_cents - i.paid_cents, 0);
  const today = new Date().toISOString().slice(0, 10);
  const overdue = invoices.filter((i) => i.paid_cents < i.amount_cents && i.due_on < today);
  const week = period ? Math.min(12, Math.floor((Date.now() - new Date(period.starts_on).getTime()) / (7 * 86400000)) + 1) : null;

  return {
    student, period, next, week, plan, activities, assessments, tasks, announcements, events, invoices, holds, cases, checkins,
    stats: {
      unitsPassed: passed.length,
      gpa: gpaOf(passed.map((p) => p.grade ?? "")),
      gpaHistory,
      balance,
      overdueCents: overdue.reduce((n, i) => n + i.amount_cents - i.paid_cents, 0),
      nextDue: invoices.find((i) => i.paid_cents < i.amount_cents && i.due_on >= today) ?? null,
      openTasks: tasks.filter((t) => !t.completed_at).length,
      unread: announcements.filter((a) => !a.read).length,
    },
  };
}
export type PortalData = Awaited<ReturnType<typeof getPortal>>;

// ───────────────────────── Study plan ─────────────────────────

export async function withdrawUnit(user: SessionUser, unitCode: string) {
  const sid = own(user);
  return tx(async (t) => {
    const e = (await t.query<{ id: string; status: string; period_id: string; census_on: string; last_withdraw_on: string; ends_on: string }>(
      `select e.id, e.status, e.period_id, sp.census_on::text, sp.last_withdraw_on::text, sp.ends_on::text from enrolments e join study_periods sp on sp.id = e.period_id
        where e.student_id = $1 and e.unit_code = $2 and e.status = 'enrolled' and sp.starts_on <= current_date and sp.ends_on >= current_date for update of e`, [sid, unitCode])).rows[0];
    if (!e) throw new Error(`You are not enrolled in ${unitCode} this trimester.`);
    const timing = withdrawalTiming(new Date().toISOString().slice(0, 10), e);
    if (timing === "too_late") throw new Error("The last date to withdraw without a fail has passed. Ask Registry about your options.");
    await t.query(`update enrolments set status = 'withdrawn', grade = null, updated_at = now() where id = $1`, [e.id]);
    await t.query(`delete from class_registrations where student_id = $1 and activity_id in (select id from class_activities where unit_code = $2 and period_id = $3)`, [sid, unitCode, e.period_id]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "enrolment.unit_withdrawn", subjectType: "student", subjectId: sid, detail: { unit_code: unitCode, period: e.period_id, timing } });
    await publishEvent(t, {
      type: "enrolment.unit_withdrawn", idempotencyKey: `withdraw-${sid}-${unitCode}-${e.period_id}`, actorId: user.id,
      payload: { subject_type: "student", subject_id: sid, student_name: user.full_name, student_user_id: user.id, unit_code: unitCode,
        timing: timing === "before_census" ? "before census (no fee for this unit)" : "after census (fees still apply, no fail grade)" },
    });
    return timing;
  });
}

/** Enrol in the planned units of the next trimester, enforcing blocking tasks, holds, prerequisites and the load limit. */
export async function enrolNextPeriod(user: SessionUser) {
  const sid = own(user);
  return tx(async (t) => {
    const blockers = (await t.query<{ title: string }>(`select title from student_tasks where student_id = $1 and blocks_enrolment and completed_at is null`, [sid])).rows;
    if (blockers.length) throw new Error(`Complete this task first: ${blockers.map((b) => b.title).join("; ")}.`);
    const holdRows = (await t.query<{ reason: string }>(`select reason from holds where student_id = $1 and cleared_at is null and blocks ilike '%enrolment%'`, [sid])).rows;
    if (holdRows.length) throw new Error(`A hold on your account blocks enrolment: ${holdRows[0].reason}.`);
    const next = (await t.query<{ id: string; label: string }>(`select id, label from study_periods where starts_on > current_date order by starts_on limit 1`)).rows[0];
    if (!next) throw new Error("There is no upcoming trimester open for enrolment.");
    const planned = (await t.query<{ unit_code: string; prerequisites: string[] }>(
      `select e.unit_code, u.prerequisites from enrolments e join units u on u.code = e.unit_code where e.student_id = $1 and e.period_id = $2 and e.status = 'planned'`, [sid, next.id])).rows;
    if (!planned.length) throw new Error(`You have no planned units for ${next.label}.`);
    if (planned.length > 4) throw new Error("You can enrol in at most 4 units in a trimester without an overload approval.");
    const met = new Set((await t.query<{ unit_code: string }>(`select unit_code from enrolments where student_id = $1 and status in ('passed','enrolled')`, [sid])).rows.map((r) => r.unit_code));
    for (const p of planned) {
      const missing = p.prerequisites.filter((x) => !met.has(x));
      if (missing.length) throw new Error(`${p.unit_code} needs ${missing.join(" and ")} first.`);
    }
    await t.query(`update enrolments set status = 'enrolled', updated_at = now() where student_id = $1 and period_id = $2 and status = 'planned'`, [sid, next.id]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "enrolment.self_enrolled", subjectType: "student", subjectId: sid, detail: { period: next.id, units: planned.map((p) => p.unit_code) } });
    return { period: next.label, units: planned.map((p) => p.unit_code) };
  });
}

// ───────────────────────── Timetable ─────────────────────────

export async function switchActivity(user: SessionUser, activityId: string) {
  const sid = own(user);
  return tx(async (t) => {
    const a = (await t.query<{ id: string; unit_code: string; period_id: string; kind: string; weekday: number; starts: string; ends: string; capacity: number; base_taken: number }>(
      `select a.id, a.unit_code, a.period_id, a.kind, a.weekday, to_char(a.starts,'HH24:MI') starts, to_char(a.ends,'HH24:MI') ends, a.capacity, a.base_taken from class_activities a
        where a.id = $1 and exists (select 1 from enrolments e where e.student_id = $2 and e.unit_code = a.unit_code and e.period_id = a.period_id and e.status = 'enrolled')`, [activityId, sid])).rows[0];
    if (!a) throw new Error("That class is not part of a unit you are enrolled in.");
    const taken = (await t.query<{ n: number }>(`select count(*)::int n from class_registrations where activity_id = $1 and student_id <> $2`, [a.id, sid])).rows[0].n;
    if (a.base_taken + taken >= a.capacity) throw new Error("That class is full. Choose another time.");
    const others = (await t.query<{ id: string; unit_code: string; kind: string; weekday: number; starts: string; ends: string }>(
      `select a.id, a.unit_code, a.kind, a.weekday, to_char(a.starts,'HH24:MI') starts, to_char(a.ends,'HH24:MI') ends from class_registrations r join class_activities a on a.id = r.activity_id
        where r.student_id = $1 and a.period_id = $2 and not (a.unit_code = $3 and a.kind = $4)`, [sid, a.period_id, a.unit_code, a.kind])).rows;
    const clash = others.find((o) => overlaps(o, a));
    if (clash) throw new Error(`That time clashes with your ${clash.unit_code} ${clash.kind}.`);
    await t.query(`delete from class_registrations where student_id = $1 and activity_id in (select id from class_activities where unit_code = $2 and period_id = $3 and kind = $4)`, [sid, a.unit_code, a.period_id, a.kind]);
    await t.query(`insert into class_registrations(student_id, activity_id) values ($1,$2)`, [sid, a.id]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "timetable.class_changed", subjectType: "student", subjectId: sid, detail: { activity: a.id } });
    return a;
  });
}

// ───────────────────────── Tasks ─────────────────────────

export async function setTaskDone(user: SessionUser, taskId: string, done: boolean) {
  const sid = own(user);
  return tx(async (t) => {
    const task = (await t.query<{ action_kind: string | null; title: string }>(`select action_kind, title from student_tasks where id = $1 and student_id = $2`, [taskId, sid])).rows[0];
    if (!task) throw new Error("Task not found.");
    if (task.action_kind) throw new Error("This task is completed by its action button.");
    await t.query(`update student_tasks set completed_at = ${done ? "now()" : "null"} where id = $1`, [taskId]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: done ? "student_task.completed" : "student_task.reopened", subjectType: "student", subjectId: sid, detail: { task: taskId } });
    return task.title;
  });
}

/** Mandatory tasks with an action (accept an agreement, confirm details). */
export async function respondToTask(user: SessionUser, taskId: string) {
  const sid = own(user);
  return tx(async (t) => {
    const task = (await t.query<{ action_kind: string | null; title: string; completed_at: string | null }>(
      `select action_kind, title, completed_at from student_tasks where id = $1 and student_id = $2 for update`, [taskId, sid])).rows[0];
    if (!task || !task.action_kind) throw new Error("Task not found.");
    if (task.completed_at) return task.title;
    await t.query(`update student_tasks set completed_at = now() where id = $1`, [taskId]);
    await audit(t, {
      actorId: user.id, actorLabel: user.full_name, subjectType: "student", subjectId: sid,
      action: task.action_kind === "accept_agreement" ? "policy.agreement_accepted" : "student.details_confirmed", detail: { task: taskId, title: task.title },
    });
    return task.title;
  });
}

export async function addPersonalTask(user: SessionUser, title: string, due: string | null) {
  const sid = own(user);
  return tx(async (t) => {
    const id = `ST-${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
    await t.query(`insert into student_tasks(id, student_id, title, source, due_at) values ($1,$2,$3,'Personal',$4)`, [id, sid, title, due ? `${due}T12:59:00Z` : null]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "student_task.added", subjectType: "student", subjectId: sid, detail: { task: id } });
    return id;
  });
}

// ───────────────────────── Engagement ─────────────────────────

export async function markAnnouncementsRead(user: SessionUser, id?: string) {
  own(user);
  await tx(async (t) => {
    await t.query(`insert into announcement_reads(user_id, announcement_id) select $1, id from announcements where ($2::text is null or id = $2) on conflict do nothing`, [user.id, id ?? null]);
  });
}

export async function toggleRsvp(user: SessionUser, eventId: string) {
  own(user);
  return tx(async (t) => {
    const e = (await t.query<{ title: string; capacity: number; going: number; mine: boolean }>(
      `select e.title, e.capacity, e.base_going + (select count(*)::int from event_rsvps r where r.event_id = e.id and not r.waitlisted) going,
              exists(select 1 from event_rsvps r where r.event_id = e.id and r.user_id = $2) mine from portal_events e where e.id = $1 for update`, [eventId, user.id])).rows[0];
    if (!e) throw new Error("Event not found.");
    let waitlisted = false;
    if (e.mine) {
      await t.query(`delete from event_rsvps where user_id = $1 and event_id = $2`, [user.id, eventId]);
      // The first person on the waitlist takes the freed place.
      await t.query(`update event_rsvps set waitlisted = false where event_id = $1 and waitlisted and user_id = (select user_id from event_rsvps where event_id = $1 and waitlisted order by created_at limit 1)`, [eventId]);
    } else {
      waitlisted = e.going >= e.capacity;
      await t.query(`insert into event_rsvps(user_id, event_id, waitlisted) values ($1,$2,$3)`, [user.id, eventId, waitlisted]);
    }
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: e.mine ? "event.rsvp_cancelled" : waitlisted ? "event.waitlisted" : "event.rsvp", subjectType: "event", subjectId: eventId });
    return { title: e.title, going: !e.mine, waitlisted };
  });
}

/** Private: the mood is never shown to staff. Two low check-ins in a row suggest support. */
export async function checkIn(user: SessionUser, mood: number) {
  const sid = own(user);
  return tx(async (t) => {
    await t.query(`insert into wellbeing_checkins(student_id, mood) values ($1,$2)`, [sid, mood]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "wellbeing.checked_in", subjectType: "student", subjectId: sid });
    const last = (await t.query<{ mood: number }>(`select mood from wellbeing_checkins where student_id = $1 order by created_at desc, id desc limit 2`, [sid])).rows;
    return { suggestSupport: last.length === 2 && last.every((r) => r.mood <= 2) };
  });
}
