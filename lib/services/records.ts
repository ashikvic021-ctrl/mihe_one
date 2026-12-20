import "server-only";
import { one, rows, tx } from "@/lib/db";
import { audit, publishEvent } from "@/lib/workflow/engine";
import { has, type SessionUser } from "@/lib/auth/session";

// ───────────────────────── Students ─────────────────────────
export type StudentRow = {
  id: string; full_name: string; email: string; programme: string; programme_code: string; campus: string; status: string; academic_standing: string;
  units_completed: number; total_units: number; adviser: string | null; agency: string | null; commenced_on: string; international: boolean;
};

const STUDENT_BASE = `select s.id, s.full_name, s.email, p.name programme, p.code programme_code, c.name campus, s.status, s.academic_standing, s.units_completed,
                             p.total_units, u.full_name adviser, a.name agency, s.commenced_on, s.international
                        from students s join programmes p on p.id = s.programme_id join campuses c on c.id = s.campus_id
                        left join users u on u.id = s.adviser_id left join agencies a on a.id = s.agency_id`;

export async function listStudents(filter: { q?: string; standing?: string; programme?: string; campus?: string; page?: number }) {
  const where: string[] = ["true"];
  const params: unknown[] = [];
  if (filter.q) { params.push(`%${filter.q}%`); where.push(`(s.full_name ilike $${params.length} or s.id ilike $${params.length} or s.email ilike $${params.length})`); }
  if (filter.standing) { params.push(filter.standing); where.push(`s.academic_standing = $${params.length}`); }
  if (filter.programme) { params.push(filter.programme); where.push(`p.code = $${params.length}`); }
  if (filter.campus) { params.push(filter.campus); where.push(`s.campus_id = $${params.length}`); }
  const page = Math.max(1, filter.page ?? 1);
  const total = (await one<{ n: number }>(`select count(*)::int n from students s join programmes p on p.id = s.programme_id where ${where.join(" and ")}`, params))!.n;
  const list = await rows<StudentRow>(`${STUDENT_BASE} where ${where.join(" and ")} order by s.full_name limit 25 offset ${(page - 1) * 25}`, params);
  return { total, page, pages: Math.max(1, Math.ceil(total / 25)), list };
}

/** Student 360. Field-level rules: fees need students.finance; confidential interventions need students.confidential. */
export async function getStudent360(user: SessionUser, id: string) {
  if (user.role === "student" && user.student_id !== id) return null;
  if (user.role !== "student" && !has(user, "students.view")) return null;
  const s = await one<StudentRow>(`${STUDENT_BASE} where s.id = $1`, [id]);
  if (!s) return null;
  const seeFinance = user.role === "student" || has(user, "students.finance");
  const seeConfidential = has(user, "students.confidential");
  const invoices = seeFinance ? await rows<{ id: string; description: string; amount_cents: string; paid_cents: string; due_on: string }>(
    `select id, description, amount_cents::text, paid_cents::text, due_on from invoices where student_id = $1 order by due_on`, [id]) : null;
  const interventions = user.role === "student" ? [] : await rows<{ id: string; kind: string; summary: string; confidential: boolean; created_at: string; author: string | null }>(
    `select i.id, i.kind, case when i.confidential and not $2 then null else i.summary end summary, i.confidential, i.created_at, u.full_name author
       from support_interventions i left join users u on u.id = i.created_by where i.student_id = $1 order by i.created_at desc`, [id, seeConfidential]);
  const cases = await rows<{ id: string; number: string; subject: string; status: string; created_at: string; sensitive: boolean }>(
    `select c.id, c.number, c.subject, c.status, c.created_at, sc.sensitive from cases c join service_categories sc on sc.id = c.category_id
      where c.student_id = $1 ${user.role !== "student" && !has(user, "connect.sensitive") ? "and not sc.sensitive" : ""} order by c.created_at desc`, [id]);
  const timeline = await rows<{ id: string; source: string; title: string; occurred_at: string }>(
    `select id::text, source, title, occurred_at from activities where subject_type = 'student' and subject_id = $1 order by occurred_at desc limit 30`, [id]);
  const tasks = user.role === "student" ? [] : await rows<{ id: string; title: string; status: string; due_at: string | null }>(
    `select id, title, status, due_at from tasks where subject_type = 'student' and subject_id = $1 order by created_at desc`, [id]);
  if (user.role !== "student") await tx((t) => audit(t, { actorId: user.id, actorLabel: user.full_name, action: "student.viewed", subjectType: "student", subjectId: id }));
  return { student: s, invoices, interventions, cases, timeline, tasks, seeFinance, seeConfidential };
}

export async function raiseAcademicAlert(user: SessionUser, studentId: string, concern: string) {
  return tx(async (t) => {
    const s = (await t.query<{ full_name: string; adviser_id: string | null }>(`select full_name, adviser_id from students where id = $1`, [studentId])).rows[0];
    if (!s) throw new Error("Student not found.");
    await t.query(`update students set academic_standing = case when academic_standing = 'satisfactory' then 'monitoring' else academic_standing end where id = $1`, [studentId]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "academic.alert_raised", subjectType: "student", subjectId: studentId, detail: { concern } });
    return publishEvent(t, {
      type: "academic.alert.created", idempotencyKey: `alert-${studentId}-${Date.now()}`, actorId: user.id,
      payload: { subject_type: "student", subject_id: studentId, student_name: s.full_name, adviser_id: s.adviser_id ?? "", raised_by_name: user.full_name, concern },
    });
  });
}

export async function requestRefund(user: SessionUser, studentId: string, amountCents: number, reason: string) {
  return tx(async (t) => {
    const s = (await t.query<{ full_name: string }>(`select full_name from students where id = $1`, [studentId])).rows[0];
    if (!s) throw new Error("Student not found.");
    const su = (await t.query<{ id: string }>(`select id from users where student_id = $1`, [studentId])).rows[0];
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "refund.requested", subjectType: "student", subjectId: studentId, detail: { amount_cents: amountCents, reason } });
    return publishEvent(t, {
      type: "refund.requested", idempotencyKey: `refund-${studentId}-${Date.now()}`, actorId: user.id,
      payload: { subject_type: "student", subject_id: studentId, student_name: s.full_name, student_user_id: su?.id ?? "", amount_cents: amountCents, amount_display: `A$${(amountCents / 100).toFixed(2)}`, reason, requested_by: user.id },
    });
  });
}

export async function financeOverview() {
  const totals = (await one<{ billed: string; paid: string; overdue: string; overdue_n: number }>(
    `select sum(amount_cents)::text billed, sum(paid_cents)::text paid, coalesce(sum(amount_cents - paid_cents) filter (where due_on < current_date),0)::text overdue,
            count(*) filter (where due_on < current_date and paid_cents < amount_cents)::int overdue_n from invoices`))!;
  const overdue = await rows<{ id: string; student_id: string; full_name: string; balance: string; due_on: string }>(
    `select i.id, i.student_id, s.full_name, (i.amount_cents - i.paid_cents)::text balance, i.due_on from invoices i join students s on s.id = i.student_id
      where i.due_on < current_date and i.paid_cents < i.amount_cents order by i.due_on limit 50`);
  return { totals, overdue };
}

// ───────────────────────── Admissions ─────────────────────────
export async function admissionsPipeline() {
  return rows<{ id: string; applicant_name: string; programme: string; agency: string | null; stage: string; submitted_at: string }>(
    `select a.id, a.applicant_name, p.code programme, ag.name agency, a.stage, a.submitted_at from applications a join programmes p on p.id = a.programme_id
       left join agencies ag on ag.id = a.agency_id order by a.submitted_at desc`);
}

export async function confirmEnrolment(user: SessionUser, applicationId: string) {
  return tx(async (t) => {
    const a = (await t.query<{ applicant_name: string; stage: string; code: string }>(
      `select a.applicant_name, a.stage, p.code from applications a join programmes p on p.id = a.programme_id where a.id = $1 for update`, [applicationId])).rows[0];
    if (!a) throw new Error("Application not found.");
    if (a.stage !== "accepted") throw new Error("Only accepted offers can be confirmed for enrolment.");
    await t.query(`update applications set stage = 'enrolled' where id = $1`, [applicationId]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "enrolment.confirmed", subjectType: "application", subjectId: applicationId });
    return publishEvent(t, {
      type: "enrolment.confirmed", idempotencyKey: `enrol-${applicationId}`, actorId: user.id,
      payload: { subject_type: "application", subject_id: applicationId, applicant_name: a.applicant_name, applicant_email: "applicant@demo.mihe.invalid", programme_code: a.code },
    });
  });
}

// ───────────────────────── Campus ─────────────────────────
export async function campusAssets() {
  return rows<{ id: string; name: string; category: string; status: string; room: string; campus: string; open_orders: number }>(
    `select a.id, a.name, a.category, a.status, r.name room, c.name campus,
            (select count(*)::int from tasks t where t.subject_type = 'asset' and t.subject_id = a.id and t.status in ('open','in_progress')) open_orders
       from assets a join rooms r on r.id = a.room_id join campuses c on c.id = r.campus_id order by c.name, r.name`);
}

export async function reportFault(user: SessionUser, assetId: string, description: string) {
  return tx(async (t) => {
    const a = (await t.query<{ name: string; room: string; campus: string }>(
      `select a.name, r.name room, c.name campus from assets a join rooms r on r.id = a.room_id join campuses c on c.id = r.campus_id where a.id = $1`, [assetId])).rows[0];
    if (!a) throw new Error("Asset not found.");
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "asset.fault_reported", subjectType: "asset", subjectId: assetId, detail: { description } });
    return publishEvent(t, {
      type: "asset.fault.reported", idempotencyKey: `fault-${assetId}-${Date.now()}`, actorId: user.id,
      payload: { subject_type: "asset", subject_id: assetId, asset_id: assetId, asset_name: a.name, room_name: `${a.room} (${a.campus})`, reported_by_name: user.full_name, description },
    });
  });
}

export async function markAssetRepaired(user: SessionUser, assetId: string) {
  await tx(async (t) => {
    await t.query(`update assets set status = 'operational' where id = $1`, [assetId]);
    await t.query(`update tasks set status = 'done', completed_at = now(), completed_by = $2 where subject_type = 'asset' and subject_id = $1 and status <> 'done'`, [assetId, user.id]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "asset.repaired", subjectType: "asset", subjectId: assetId });
  });
}

// ───────────────────────── Governance ─────────────────────────
export async function obligations() {
  return rows<{ id: string; title: string; source: string; owner: string | null; due_on: string; status: string; evidence_count: number; notes: string | null; days_left: number }>(
    `select o.id, o.title, o.source, u.full_name owner, o.due_on, o.status, o.evidence_count, o.notes, (o.due_on - current_date)::int days_left
       from obligations o left join users u on u.id = o.owner_id order by o.status = 'complete', o.due_on`);
}

export async function risks() {
  return rows<{ id: string; title: string; category: string; likelihood: number; impact: number; owner: string | null; treatment: string; status: string; reviewed_on: string }>(
    `select r.id, r.title, r.category, r.likelihood, r.impact, u.full_name owner, r.treatment, r.status, r.reviewed_on from risks r left join users u on u.id = r.owner_id
      order by r.likelihood * r.impact desc`);
}

export async function automatedDecisions() {
  return rows<{ id: string; name: string; workflow_id: string | null; information_used: string; ai_involvement: string; human_oversight: string; significant_effect: boolean }>(
    `select * from automated_decisions order by id`);
}

export async function setObligationStatus(user: SessionUser, id: string, status: string, addEvidence: boolean) {
  await tx(async (t) => {
    await t.query(`update obligations set status = $2, evidence_count = evidence_count + $3 where id = $1`, [id, status, addEvidence ? 1 : 0]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "obligation.updated", subjectType: "obligation", subjectId: id, detail: { status, evidence_added: addEvidence } });
  });
}

/** The daily compliance scan (would run on a schedule; can be triggered by an administrator). Idempotent per obligation per day. */
export async function runDeadlineScan(actor: { id: string | null; label: string }) {
  return tx(async (t) => {
    const due = (await t.query<{ id: string; title: string; source: string; owner_id: string | null; days_left: number }>(
      `select id, title, source, owner_id, (due_on - current_date)::int days_left from obligations where status <> 'complete' and due_on <= current_date + 30`)).rows;
    let created = 0;
    for (const o of due) {
      const r = await publishEvent(t, {
        type: "compliance.deadline.approaching", idempotencyKey: `deadline-${o.id}-${new Date().toISOString().slice(0, 10)}`, actorId: actor.id,
        payload: { subject_type: "obligation", subject_id: o.id, title: o.title, source: o.source, owner_id: o.owner_id ?? "", days_left: o.days_left },
      });
      if (!r.duplicate) created++;
    }
    await audit(t, { actorId: actor.id, actorLabel: actor.label, action: "compliance.scan_run", detail: { due: due.length, new_events: created } });
    return { due: due.length, created };
  });
}
