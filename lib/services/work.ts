import "server-only";
import { one, rows, tx } from "@/lib/db";
import { audit, resumeAfterDecision } from "@/lib/workflow/engine";
import { has, type SessionUser } from "@/lib/auth/session";
import type { Permission } from "@/lib/auth/permissions";

// Which teams a role belongs to, for "my team's tasks".
const TEAM_BY_ROLE: Record<string, string[]> = {
  executive: ["Executive Office"],
  operations_manager: ["Campus", "IT & Facilities"],
  admissions_officer: ["Registry", "Admissions"],
  student_success: ["Student Success"],
  finance_officer: ["Finance"],
  compliance_officer: ["Governance"],
  lecturer: [],
  it_facilities: ["IT & Facilities", "IT"],
  system_admin: ["IT"],
  student: [],
};

export type TaskRow = {
  id: string; title: string; detail: string | null; team: string | null; assignee_id: string | null; assignee_name: string | null;
  status: string; priority: string; due_at: string | null; subject_type: string | null; subject_id: string | null; source: string; created_at: string;
};

export async function listTasks(user: SessionUser, view: "mine" | "team" | "all" | "overdue" | "done" = "mine") {
  const teams = TEAM_BY_ROLE[user.role] ?? [];
  const clauses: string[] = [];
  const params: unknown[] = [];
  const scopeAll = has(user, "tasks.view_all");
  if (view === "mine") { params.push(user.id, teams); clauses.push(`(t.assignee_id = $1 or (t.assignee_id is null and t.team = any($2)))`); }
  else if (view === "team" || !scopeAll) { params.push(user.id, teams); clauses.push(`(t.assignee_id = $1 or t.team = any($2))`); }
  if (view === "done") clauses.push(`t.status = 'done'`);
  else clauses.push(`t.status in ('open','in_progress')`);
  if (view === "overdue") clauses.push(`t.due_at < now()`);
  return rows<TaskRow>(
    `select t.id, t.title, t.detail, t.team, t.assignee_id, u.full_name assignee_name, t.status, t.priority, t.due_at, t.subject_type, t.subject_id, t.source, t.created_at
       from tasks t left join users u on u.id = t.assignee_id
      where ${clauses.join(" and ")}
      order by (t.due_at is null), t.due_at asc limit 200`,
    params,
  );
}

export async function canTouchTask(user: SessionUser, taskId: string) {
  const t = await one<{ assignee_id: string | null; team: string | null }>(`select assignee_id, team from tasks where id = $1`, [taskId]);
  if (!t) return false;
  const teams = TEAM_BY_ROLE[user.role] ?? [];
  return t.assignee_id === user.id || (t.team !== null && teams.includes(t.team)) || has(user, "tasks.view_all");
}

export async function setTaskStatus(user: SessionUser, taskId: string, status: "open" | "in_progress" | "done") {
  if (!(await canTouchTask(user, taskId))) throw new Error("This task is not assigned to you or your team.");
  await tx(async (t) => {
    await t.query(
      `update tasks set status = $2, completed_at = case when $2 = 'done' then now() else null end, completed_by = case when $2 = 'done' then $3 else null end where id = $1`,
      [taskId, status, user.id],
    );
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: `task.${status}`, subjectType: "task", subjectId: taskId });
  });
}

export async function createTask(user: SessionUser, input: { title: string; team: string | null; assignee_id: string | null; priority: string; due_at: string | null }) {
  await tx(async (t) => {
    const r = await t.query<{ id: string }>(
      `insert into tasks(title, team, assignee_id, priority, due_at, source) values ($1,$2,$3,$4,$5,'manual') returning id`,
      [input.title, input.team, input.assignee_id, input.priority, input.due_at],
    );
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "task.created", subjectType: "task", subjectId: r.rows[0].id, detail: { title: input.title } });
  });
}

export type ApprovalRow = {
  id: string; kind: string; title: string; detail: string | null; amount_cents: string | null; required_permission: Permission; status: string;
  requested_by: string; requester_name: string; decided_by: string | null; decider_name: string | null; decision_note: string | null; created_at: string; decided_at: string | null;
};

const APPROVAL_PERMS: Permission[] = ["approvals.general", "approvals.finance", "approvals.academic"];

export async function listApprovals(user: SessionUser, status: "pending" | "decided" = "pending") {
  const perms = APPROVAL_PERMS.filter((p) => has(user, p));
  return rows<ApprovalRow>(
    `select a.id, a.kind, a.title, a.detail, a.amount_cents::text, a.required_permission, a.status, a.requested_by, r.full_name requester_name,
            a.decided_by, d.full_name decider_name, a.decision_note, a.created_at, a.decided_at
       from approvals a join users r on r.id = a.requested_by left join users d on d.id = a.decided_by
      where (a.required_permission = any($1) or a.requested_by = $2) and ${status === "pending" ? "a.status = 'pending'" : "a.status <> 'pending'"}
      order by a.created_at desc limit 100`,
    [perms, user.id],
  );
}

/**
 * Decide an approval. Enforced here (and by a database constraint): the decider must hold the
 * approval's permission and must not be the person who requested it (maker-checker).
 */
export async function decideApproval(user: SessionUser, approvalId: string, decision: "approved" | "rejected", note: string | null) {
  return tx(async (t) => {
    const a = (await t.query<{ status: string; requested_by: string; required_permission: Permission; execution_id: string | null; title: string }>(
      `select status, requested_by, required_permission, execution_id, title from approvals where id = $1 for update`, [approvalId],
    )).rows[0];
    if (!a) throw new Error("Approval not found.");
    if (a.status !== "pending") throw new Error("This approval has already been decided.");
    if (!has(user, a.required_permission)) throw new Error(`Only someone with ${a.required_permission} can decide this.`);
    if (a.requested_by === user.id) throw new Error("You raised this request, so someone else must decide it (maker-checker).");
    await t.query(`update approvals set status = $2, decided_by = $3, decision_note = $4, decided_at = now() where id = $1`, [approvalId, decision, user.id, note]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: `approval.${decision}`, subjectType: "approval", subjectId: approvalId, detail: { title: a.title, note } });
    await t.query(`insert into notifications(recipient_id, channel, title, body) values ($1,'in_app',$2,$3)`, [
      a.requested_by, `Your request was ${decision}`, `${a.title}${note ? ` — ${note}` : ""}`,
    ]);
    if (a.execution_id) await resumeAfterDecision(t, a.execution_id, decision, note);
  });
}

export async function listNotifications(user: SessionUser) {
  return rows<{ id: string; title: string; body: string; channel: string; read_at: string | null; created_at: string }>(
    `select id, title, body, channel, read_at, created_at from notifications where recipient_id = $1 order by created_at desc limit 30`, [user.id],
  );
}

export async function markNotificationsRead(user: SessionUser) {
  await tx((t) => t.query(`update notifications set read_at = now() where recipient_id = $1 and read_at is null`, [user.id]));
}

export async function counts(user: SessionUser) {
  const perms = APPROVAL_PERMS.filter((p) => has(user, p));
  const teams = TEAM_BY_ROLE[user.role] ?? [];
  return (await one<{ tasks: number; approvals: number; unread: number }>(
    `select (select count(*)::int from tasks where status in ('open','in_progress') and (assignee_id = $1 or (assignee_id is null and team = any($3)))) tasks,
            (select count(*)::int from approvals where status = 'pending' and required_permission = any($2) and requested_by <> $1) approvals,
            (select count(*)::int from notifications where recipient_id = $1 and read_at is null) unread`,
    [user.id, perms, teams],
  ))!;
}

export async function listAudit(filter: { q?: string; limit?: number }) {
  const params: unknown[] = [];
  let where = "";
  if (filter.q) { params.push(`%${filter.q}%`); where = `where action ilike $1 or actor_label ilike $1 or subject_id ilike $1 or detail::text ilike $1`; }
  return rows<{ id: string; occurred_at: string; actor_label: string; action: string; subject_type: string | null; subject_id: string | null; detail: Record<string, unknown> }>(
    `select id::text, occurred_at, actor_label, action, subject_type, subject_id, detail from audit_log ${where} order by id desc limit ${filter.limit ?? 200}`, params,
  );
}

export async function staffDirectory() {
  return rows<{ id: string; full_name: string; title: string }>(`select id, full_name, title from users where role <> 'student' and is_active order by full_name`);
}
