import "server-only";
import { one, rows, tx } from "@/lib/db";
import { audit, publishEvent } from "@/lib/workflow/engine";
import { has, type SessionUser } from "@/lib/auth/session";

export type CaseRow = {
  id: string; number: string; student_id: string | null; student_name: string | null; category_id: string; category: string; sensitive: boolean;
  subject: string; description: string; priority: string; status: string; assigned_team: string; assignee_name: string | null; due_at: string; created_at: string; resolved_at: string | null;
};

const BASE = `select c.id, c.number, c.student_id, s.full_name student_name, c.category_id, sc.name category, sc.sensitive, c.subject, c.description,
                     c.priority, c.status, c.assigned_team, u.full_name assignee_name, c.due_at, c.created_at, c.resolved_at
                from cases c join service_categories sc on sc.id = c.category_id left join students s on s.id = c.student_id left join users u on u.id = c.assignee_id`;

/** Staff see non-sensitive cases with connect.view; sensitive categories also need connect.sensitive. Students see only their own. */
function scope(user: SessionUser, params: unknown[]) {
  if (user.role === "student") { params.push(user.student_id); return `c.student_id = $${params.length}`; }
  if (!has(user, "connect.view")) return "false";
  return has(user, "connect.sensitive") ? "true" : "not sc.sensitive";
}

export async function listCases(user: SessionUser, view: "open" | "breached" | "resolved" | "all" = "open") {
  const params: unknown[] = [];
  const where = [scope(user, params)];
  if (view === "open") where.push(`c.status not in ('resolved','closed')`);
  if (view === "breached") where.push(`c.status not in ('resolved','closed') and c.due_at < now()`);
  if (view === "resolved") where.push(`c.status in ('resolved','closed')`);
  return rows<CaseRow>(`${BASE} where ${where.join(" and ")} order by c.status in ('resolved','closed'), c.due_at asc limit 200`, params);
}

export async function getCase(user: SessionUser, id: string) {
  const params: unknown[] = [id];
  const c = await one<CaseRow>(`${BASE} where c.id = $1 and ${scope(user, params)}`, params);
  if (!c) return null;
  const notes = await rows<{ id: string; body: string; internal: boolean; author: string | null; created_at: string }>(
    `select n.id, n.body, n.internal, u.full_name author, n.created_at from case_notes n left join users u on u.id = n.author_id
      where n.case_id = $1 ${user.role === "student" ? "and not n.internal" : ""} order by n.created_at`, [id],
  );
  const tasks = user.role === "student" ? [] : await rows<{ id: string; title: string; status: string; due_at: string | null; team: string | null }>(
    `select id, title, status, due_at, team from tasks where subject_type = 'case' and subject_id = $1 order by created_at`, [id],
  );
  return { case: c, notes, tasks };
}

export async function categories() {
  return rows<{ id: string; name: string; team: string; sla_hours: number; sensitive: boolean }>(`select * from service_categories order by name`);
}

export async function createCase(user: SessionUser, input: { student_id: string | null; category_id: string; subject: string; description: string; priority: string }) {
  const studentId = user.role === "student" ? user.student_id : input.student_id;
  return tx(async (t) => {
    const cat = (await t.query<{ name: string; team: string; sla_hours: number }>(`select name, team, sla_hours from service_categories where id = $1`, [input.category_id])).rows[0];
    if (!cat) throw new Error("Choose a valid category.");
    const student = studentId ? (await t.query<{ full_name: string }>(`select full_name from students where id = $1`, [studentId])).rows[0] : null;
    if (studentId && !student) throw new Error("Student not found.");
    const c = (await t.query<{ id: string; number: string }>(
      `insert into cases(student_id, category_id, subject, description, priority, assigned_team, created_by, due_at)
       values ($1,$2,$3,$4,$5,$6,$7, now() + make_interval(hours => $8)) returning id, number`,
      [studentId, input.category_id, input.subject, input.description, input.priority, cat.team, user.id, cat.sla_hours],
    )).rows[0];
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "case.created", subjectType: "case", subjectId: c.id, detail: { number: c.number } });
    const studentUser = studentId ? (await t.query<{ id: string }>(`select id from users where student_id = $1`, [studentId])).rows[0]?.id ?? "" : "";
    await publishEvent(t, {
      type: "case.created", idempotencyKey: `case-${c.id}`, actorId: user.id,
      payload: { subject_type: "case", subject_id: c.id, case_number: c.number, subject: input.subject, category: cat.name, team: cat.team, sla_hours: cat.sla_hours, priority: input.priority, student_name: student?.full_name ?? "there", student_user_id: studentUser },
    });
    return c;
  });
}

export async function addCaseNote(user: SessionUser, caseId: string, body: string, internal: boolean) {
  const found = await getCase(user, caseId);
  if (!found) throw new Error("Case not found.");
  if (user.role !== "student" && !has(user, "connect.manage")) throw new Error("You can view but not update cases.");
  await tx(async (t) => {
    await t.query(`insert into case_notes(case_id, author_id, body, internal) values ($1,$2,$3,$4)`, [caseId, user.id, body, user.role === "student" ? false : internal]);
    if (user.role === "student" && found.case.status === "awaiting_student") await t.query(`update cases set status = 'in_progress' where id = $1`, [caseId]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "case.note_added", subjectType: "case", subjectId: caseId, detail: { internal } });
  });
}

export async function setCaseStatus(user: SessionUser, caseId: string, status: "in_progress" | "awaiting_student" | "resolved") {
  if (!has(user, "connect.manage")) throw new Error("You can view but not update cases.");
  const found = await getCase(user, caseId);
  if (!found) throw new Error("Case not found.");
  await tx(async (t) => {
    await t.query(`update cases set status = $2, resolved_at = case when $2 = 'resolved' then now() else null end, assignee_id = coalesce(assignee_id, $3) where id = $1`, [caseId, status, user.id]);
    if (status === "resolved") await t.query(`update tasks set status = 'done', completed_at = now(), completed_by = $2 where subject_type = 'case' and subject_id = $1 and status <> 'done'`, [caseId, user.id]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: `case.${status}`, subjectType: "case", subjectId: caseId });
    const su = found.case.student_id ? (await t.query<{ id: string }>(`select id from users where student_id = $1`, [found.case.student_id])).rows[0] : null;
    if (su) await t.query(`insert into notifications(recipient_id, channel, title, body) values ($1,'in_app',$2,$3)`, [su.id, `Update on ${found.case.number}`, `Your request is now: ${status.replace("_", " ")}.`]);
  });
}
