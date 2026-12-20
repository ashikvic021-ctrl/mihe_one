import "server-only";
import { one, rows, tx } from "@/lib/db";
import { audit, runExecution, StepsSchema } from "@/lib/workflow/engine";
import type { SessionUser } from "@/lib/auth/session";

export async function workflows() {
  return rows<{ id: string; name: string; description: string; trigger_event: string; version: number; enabled: boolean; automation_level: string; owner: string | null; steps: unknown; runs_30: number; failed: number }>(
    `select w.id, w.name, w.description, w.trigger_event, w.version, w.enabled, w.automation_level, d.name owner, w.steps,
            (select count(*)::int from workflow_executions e where e.workflow_id = w.id and e.started_at > now() - interval '30 days') runs_30,
            (select count(*)::int from workflow_executions e where e.workflow_id = w.id and e.status in ('failed','skipped')) failed
       from workflow_definitions w left join departments d on d.id = w.owner_department order by w.name`,
  ).then((list) => list.map((w) => ({ ...w, steps: StepsSchema.parse(w.steps) })));
}

export async function executions(filter: "attention" | "all" = "all") {
  return rows<{ id: string; workflow_id: string; workflow: string; status: string; attempts: number; last_error: string | null; started_at: string; finished_at: string | null; event_type: string }>(
    `select e.id, e.workflow_id, w.name workflow, e.status, e.attempts, e.last_error, e.started_at, e.finished_at, ev.type event_type
       from workflow_executions e join workflow_definitions w on w.id = e.workflow_id join events ev on ev.id = e.event_id
      ${filter === "attention" ? "where e.status in ('failed','skipped','waiting_approval')" : ""}
      order by e.started_at desc limit 60`,
  );
}

export async function executionDetail(id: string) {
  const ex = await one<{ id: string; workflow: string; status: string; attempts: number; last_error: string | null; started_at: string; event_type: string; payload: Record<string, unknown> }>(
    `select e.id, w.name workflow, e.status, e.attempts, e.last_error, e.started_at, ev.type event_type, ev.payload
       from workflow_executions e join workflow_definitions w on w.id = e.workflow_id join events ev on ev.id = e.event_id where e.id = $1`, [id]);
  if (!ex) return null;
  const logs = await rows<{ id: string; step_type: string; status: string; message: string; occurred_at: string }>(
    `select id::text, step_type, status, message, occurred_at from workflow_step_logs where execution_id = $1 order by id`, [id]);
  return { ...ex, logs };
}

export async function integrations() {
  return rows<{ id: string; name: string; mode: string; healthy: boolean; last_checked_at: string }>(`select * from integrations order by name`);
}

export async function setWorkflowEnabled(user: SessionUser, id: string, enabled: boolean) {
  await tx(async (t) => {
    await t.query(`update workflow_definitions set enabled = $2, updated_at = now(), updated_by = $3 where id = $1`, [id, enabled, user.id]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: enabled ? "workflow.resumed" : "workflow.paused", subjectType: "workflow", subjectId: id });
  });
}

export async function setIntegrationHealth(user: SessionUser, id: string, healthy: boolean) {
  await tx(async (t) => {
    await t.query(`update integrations set healthy = $2, last_checked_at = now() where id = $1`, [id, healthy]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: healthy ? "integration.marked_healthy" : "integration.marked_down", subjectType: "integration", subjectId: id, detail: { note: "Simulated outage control (mock integration)" } });
  });
}

export async function retryExecution(user: SessionUser, id: string) {
  return tx(async (t) => {
    const ex = (await t.query<{ status: string; workflow_id: string }>(`select status, workflow_id from workflow_executions where id = $1 for update`, [id])).rows[0];
    if (!ex) throw new Error("Execution not found.");
    if (!["failed", "skipped"].includes(ex.status)) throw new Error("Only failed or skipped executions can be retried.");
    const wf = (await t.query<{ enabled: boolean }>(`select enabled from workflow_definitions where id = $1`, [ex.workflow_id])).rows[0];
    if (!wf.enabled) throw new Error("Resume the workflow before retrying.");
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "workflow.retried", subjectType: "workflow_execution", subjectId: id });
    return runExecution(t, id);
  });
}
