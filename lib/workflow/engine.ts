/**
 * MIHE Automate — the shared workflow engine (Stage 1).
 *
 * Model: an institutional event is published once (idempotency key, unique in the database). Every
 * enabled workflow listening for that event type gets exactly one execution (unique per workflow +
 * event). Steps run in order; an approval step parks the execution until an authorised person
 * decides; an integration failure parks it as `failed` with the error, visible on the Automate page
 * with a Retry action. Nothing fails silently.
 *
 * Stage 1 runs executions in-process inside the caller's transaction. The step contract is designed
 * so a durable runner (e.g. Temporal or a queue worker) can replace `runExecution` later without
 * changing workflow definitions.
 */
import { z } from "zod";

export type Queryable = {
  query: <T>(sql: string, params?: unknown[]) => Promise<{ rows: T[] }>;
};

const when = z.object({ path: z.string(), equals: z.union([z.string(), z.number(), z.boolean()]) }).optional();

export const StepSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("create_task"),
    title: z.string(),
    detail: z.string().optional(),
    team: z.string().optional(),
    assignee: z.string().optional(),
    priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
    due_in_hours: z.number().positive().default(48),
    when,
  }),
  z.object({
    type: z.literal("request_approval"),
    kind: z.string(),
    title: z.string(),
    detail: z.string().optional(),
    required_permission: z.string(),
    when,
  }),
  z.object({
    type: z.literal("notify"),
    to: z.string(), // user id, "team:<name>" or a template like {{payload.student_user_id}}
    channel: z.enum(["in_app", "email_simulated", "sms_simulated"]).default("in_app"),
    title: z.string(),
    body: z.string(),
    when,
  }),
  z.object({
    type: z.literal("integration"),
    integration: z.string(),
    operation: z.string(),
    when,
  }),
  z.object({
    type: z.literal("set_asset_status"),
    asset: z.string(),
    status: z.enum(["operational", "fault", "maintenance", "retired"]),
    when,
  }),
]);
export type Step = z.infer<typeof StepSchema>;
export const StepsSchema = z.array(StepSchema).min(1);

export const STEP_LABELS: Record<Step["type"], string> = {
  create_task: "Create task",
  request_approval: "Request approval",
  notify: "Send notification",
  integration: "Call integration",
  set_asset_status: "Update asset status",
};

type Ctx = { payload: Record<string, unknown>; event: { type: string; id: string } };

function lookup(ctx: Ctx, pathExpr: string): unknown {
  return pathExpr.split(".").reduce<unknown>((acc, key) => (acc && typeof acc === "object" ? (acc as Record<string, unknown>)[key] : undefined), ctx);
}

export function render(template: string, ctx: Ctx): string {
  return template.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, p: string) => {
    const v = lookup(ctx, p);
    return v === undefined || v === null ? "" : String(v);
  });
}

export async function audit(db: Queryable, entry: { actorId?: string | null; actorLabel: string; action: string; subjectType?: string; subjectId?: string; detail?: Record<string, unknown> }) {
  await db.query(
    `insert into audit_log(actor_id, actor_label, action, subject_type, subject_id, detail) values ($1,$2,$3,$4,$5,$6)`,
    [entry.actorId ?? null, entry.actorLabel, entry.action, entry.subjectType ?? null, entry.subjectId ?? null, JSON.stringify(entry.detail ?? {})],
  );
}

async function log(db: Queryable, executionId: string, index: number, type: string, status: "ok" | "failed" | "waiting" | "skipped", message: string) {
  await db.query(`insert into workflow_step_logs(execution_id, step_index, step_type, status, message) values ($1,$2,$3,$4,$5)`, [executionId, index, type, status, message]);
}

export type PublishInput = { type: string; idempotencyKey: string; payload: Record<string, unknown>; actorId?: string | null };
export type PublishResult = { duplicate: boolean; eventId: string | null; executions: { id: string; workflowId: string; status: string }[] };

/** Publish an institutional event and run every enabled workflow subscribed to it. */
export async function publishEvent(db: Queryable, input: PublishInput): Promise<PublishResult> {
  const inserted = await db.query<{ id: string }>(
    `insert into events(type, idempotency_key, payload, actor_id) values ($1,$2,$3,$4) on conflict (idempotency_key) do nothing returning id`,
    [input.type, input.idempotencyKey, JSON.stringify(input.payload), input.actorId ?? null],
  );
  if (!inserted.rows.length) return { duplicate: true, eventId: null, executions: [] };
  const eventId = inserted.rows[0].id;

  const workflows = await db.query<{ id: string; version: number; enabled: boolean }>(
    `select id, version, enabled from workflow_definitions where trigger_event = $1 order by id`,
    [input.type],
  );
  const executions: PublishResult["executions"] = [];
  for (const wf of workflows.rows) {
    const created = await db.query<{ id: string }>(
      `insert into workflow_executions(workflow_id, workflow_version, event_id, status) values ($1,$2,$3,$4)
       on conflict (workflow_id, event_id) do nothing returning id`,
      [wf.id, wf.version, eventId, wf.enabled ? "running" : "skipped"],
    );
    if (!created.rows.length) continue;
    const executionId = created.rows[0].id;
    if (!wf.enabled) {
      await log(db, executionId, 0, "paused", "skipped", "Workflow is paused; no steps ran. Resume it and use Retry to run this execution.");
      executions.push({ id: executionId, workflowId: wf.id, status: "skipped" });
      continue;
    }
    const status = await runExecution(db, executionId);
    executions.push({ id: executionId, workflowId: wf.id, status });
  }
  return { duplicate: false, eventId, executions };
}

/** Run (or continue) an execution from its current step. Returns the resulting status. */
export async function runExecution(db: Queryable, executionId: string): Promise<string> {
  const ex = (
    await db.query<{ id: string; workflow_id: string; current_step: number; event_id: string; steps: unknown; type: string; payload: Record<string, unknown> }>(
      `select e.id, e.workflow_id, e.current_step, e.event_id, w.steps, ev.type, ev.payload
         from workflow_executions e join workflow_definitions w on w.id = e.workflow_id join events ev on ev.id = e.event_id
        where e.id = $1`,
      [executionId],
    )
  ).rows[0];
  if (!ex) throw new Error("Execution not found");
  const steps = StepsSchema.parse(ex.steps);
  const ctx: Ctx = { payload: ex.payload, event: { type: ex.type, id: ex.event_id } };

  await db.query(`update workflow_executions set status = 'running', attempts = attempts + 1, last_error = null where id = $1`, [executionId]);

  for (let i = ex.current_step; i < steps.length; i++) {
    const step = steps[i];
    if (step.when && lookup(ctx, step.when.path) !== step.when.equals) {
      await log(db, executionId, i, step.type, "skipped", `Condition not met (${step.when.path} ≠ ${String(step.when.equals)})`);
      await db.query(`update workflow_executions set current_step = $2 where id = $1`, [executionId, i + 1]);
      continue;
    }
    try {
      const outcome = await runStep(db, executionId, step, ctx);
      if (outcome === "waiting") {
        await db.query(`update workflow_executions set status = 'waiting_approval', current_step = $2 where id = $1`, [executionId, i + 1]);
        return "waiting_approval";
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await log(db, executionId, i, step.type, "failed", message);
      await db.query(`update workflow_executions set status = 'failed', current_step = $2, last_error = $3 where id = $1`, [executionId, i, message]);
      await audit(db, { actorLabel: "MIHE Automate", action: "workflow.failed", subjectType: "workflow_execution", subjectId: executionId, detail: { workflow: ex.workflow_id, step: i, error: message } });
      return "failed";
    }
    await db.query(`update workflow_executions set current_step = $2 where id = $1`, [executionId, i + 1]);
  }
  await db.query(`update workflow_executions set status = 'completed', finished_at = now() where id = $1`, [executionId]);
  return "completed";
}

async function runStep(db: Queryable, executionId: string, step: Step, ctx: Ctx): Promise<"ok" | "waiting"> {
  const subjectType = (ctx.payload.subject_type as string | undefined) ?? null;
  const subjectId = (ctx.payload.subject_id as string | undefined) ?? null;
  switch (step.type) {
    case "create_task": {
      const assignee = step.assignee ? render(step.assignee, ctx) || null : null;
      const title = render(step.title, ctx);
      const team = step.team ? render(step.team, ctx) || null : null;
      await db.query(
        `insert into tasks(title, detail, team, assignee_id, priority, due_at, subject_type, subject_id, source, execution_id)
         values ($1,$2,$3,$4,$5, now() + make_interval(hours => $6), $7,$8,'automation',$9)`,
        [title, step.detail ? render(step.detail, ctx) : null, team, assignee, step.priority, step.due_in_hours, subjectType, subjectId, executionId],
      );
      await log(db, executionId, -1, step.type, "ok", `Task created: ${title}${assignee ? ` (assigned to ${assignee})` : team ? ` (team ${team})` : ""}`);
      return "ok";
    }
    case "request_approval": {
      const requester = (ctx.payload.requested_by as string | undefined) ?? null;
      if (!requester) throw new Error("Approval step needs payload.requested_by (maker) for maker-checker control");
      const title = render(step.title, ctx);
      await db.query(
        `insert into approvals(kind, title, detail, amount_cents, required_permission, subject_type, subject_id, requested_by, execution_id)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [step.kind, title, step.detail ? render(step.detail, ctx) : null, (ctx.payload.amount_cents as number | undefined) ?? null, step.required_permission, subjectType, subjectId, requester, executionId],
      );
      await log(db, executionId, -1, step.type, "waiting", `Waiting for an authorised decision (${step.required_permission}): ${title}`);
      return "waiting";
    }
    case "notify": {
      const to = render(step.to, ctx);
      const isTeam = to.startsWith("team:");
      // A recipient is a MIHE ONE user id, a team, or an external address (e.g. an applicant not yet a user).
      const isUser = !isTeam && !!to && (await db.query(`select 1 from users where id = $1`, [to])).rows.length > 0;
      await db.query(
        `insert into notifications(recipient_id, recipient_label, channel, title, body) values ($1,$2,$3,$4,$5)`,
        [isUser ? to : null, isTeam ? to.slice(5) : isUser ? null : to || null, step.channel, render(step.title, ctx), render(step.body, ctx)],
      );
      const channelNote = step.channel === "in_app" ? "in-app" : `${step.channel.replace("_simulated", "")} (simulated — nothing sent externally)`;
      await log(db, executionId, -1, step.type, "ok", `Notified ${to || "(nobody)"} via ${channelNote}`);
      return "ok";
    }
    case "integration": {
      const integ = (await db.query<{ name: string; healthy: boolean; mode: string }>(`select name, healthy, mode from integrations where id = $1`, [step.integration])).rows[0];
      if (!integ) throw new Error(`Unknown integration ${step.integration}`);
      await db.query(`update integrations set last_checked_at = now() where id = $1`, [step.integration]);
      if (!integ.healthy) throw new Error(`${integ.name} is unavailable (${render(step.operation, ctx)}). The execution will resume from this step on retry.`);
      await log(db, executionId, -1, step.type, "ok", `${integ.name} (${integ.mode}): ${render(step.operation, ctx)}`);
      return "ok";
    }
    case "set_asset_status": {
      const asset = render(step.asset, ctx);
      await db.query(`update assets set status = $2 where id = $1`, [asset, step.status]);
      await log(db, executionId, -1, step.type, "ok", `Asset ${asset} marked ${step.status}`);
      return "ok";
    }
  }
}

/** Continue (or close) an execution after its approval has been decided. */
export async function resumeAfterDecision(db: Queryable, executionId: string, decision: "approved" | "rejected", note: string | null) {
  if (decision === "approved") {
    await log(db, executionId, -1, "request_approval", "ok", `Approved${note ? `: ${note}` : ""}`);
    return runExecution(db, executionId);
  }
  await log(db, executionId, -1, "request_approval", "skipped", `Rejected${note ? `: ${note}` : ""}. Remaining steps not run.`);
  await db.query(`update workflow_executions set status = 'completed', finished_at = now() where id = $1`, [executionId]);
  return "completed";
}
