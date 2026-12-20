import { beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { publishEvent, resumeAfterDecision, runExecution } from "@/lib/workflow/engine";
import { freshDb } from "../helpers/db";

let db: PGlite;
beforeAll(async () => { db = await freshDb(); });

const count = async (sql: string, p: unknown[] = []) => (await db.query<{ n: number }>(sql, p)).rows[0].n;

describe("seed", () => {
  it("loads synthetic data and real workflow history", async () => {
    expect(await count(`select count(*)::int n from students`)).toBe(386);
    expect(await count(`select count(*)::int n from workflow_executions where status = 'failed'`)).toBe(1);
    expect(await count(`select count(*)::int n from workflow_executions where status = 'waiting_approval'`)).toBe(2);
  });
});

describe("MIHE Automate engine", () => {
  it("runs a workflow once per event (idempotency)", async () => {
    const payload = { subject_type: "asset", subject_id: "AS-CT301-PJ", asset_id: "AS-CT301-PJ", asset_name: "Interactive display", room_name: "Room 301", reported_by_name: "Test", description: "Dead" };
    const first = await publishEvent(db, { type: "asset.fault.reported", idempotencyKey: "test-dup-1", payload });
    const again = await publishEvent(db, { type: "asset.fault.reported", idempotencyKey: "test-dup-1", payload });
    expect(first.duplicate).toBe(false);
    expect(first.executions[0].status).toBe("completed");
    expect(again.duplicate).toBe(true);
    expect(await count(`select count(*)::int n from tasks where subject_id = 'AS-CT301-PJ'`)).toBe(1);
    expect((await db.query<{ status: string }>(`select status from assets where id = 'AS-CT301-PJ'`)).rows[0].status).toBe("fault");
  });

  it("parks a failed integration step and resumes from it on retry", async () => {
    await db.query(`update integrations set healthy = false where id = 'moodle'`);
    const r = await publishEvent(db, { type: "enrolment.confirmed", idempotencyKey: "test-enrol-1", payload: { applicant_name: "Test Person", applicant_email: "t@demo.invalid", programme_code: "BIT" } });
    const id = r.executions[0].id;
    expect(r.executions[0].status).toBe("failed");
    expect(await count(`select count(*)::int n from tasks where execution_id = $1`, [id])).toBe(0);
    await db.query(`update integrations set healthy = true where id = 'moodle'`);
    expect(await runExecution(db, id)).toBe("completed");
    expect(await count(`select count(*)::int n from tasks where execution_id = $1`, [id])).toBe(2);
  });

  it("records paused workflows as skipped instead of dropping the event", async () => {
    await db.query(`update workflow_definitions set enabled = false where id = 'campus.asset_fault'`);
    const r = await publishEvent(db, { type: "asset.fault.reported", idempotencyKey: "test-paused", payload: { asset_id: "AS-CT302-PJ" } });
    expect(r.executions[0].status).toBe("skipped");
    await db.query(`update workflow_definitions set enabled = true where id = 'campus.asset_fault'`);
  });

  it("waits for approval, then continues only when approved", async () => {
    const r = await publishEvent(db, { type: "refund.requested", idempotencyKey: "test-refund", payload: { student_name: "X", amount_cents: 1000, amount_display: "A$10", reason: "test", requested_by: "u-fin", student_user_id: "" } });
    const id = r.executions[0].id;
    expect(r.executions[0].status).toBe("waiting_approval");
    expect(await count(`select count(*)::int n from tasks where execution_id = $1`, [id])).toBe(0);
    await resumeAfterDecision(db, id, "approved", null);
    expect(await count(`select count(*)::int n from tasks where execution_id = $1`, [id])).toBe(1);
  });

  it("skips conditional steps when the condition is false", async () => {
    const r = await publishEvent(db, { type: "case.created", idempotencyKey: "test-case-normal", payload: { priority: "normal", case_number: "MC-T", subject: "s", team: "Registry", sla_hours: 48, student_name: "s", student_user_id: "" } });
    const logs = await db.query<{ status: string }>(`select status from workflow_step_logs where execution_id = $1 order by id`, [r.executions[0].id]);
    expect(logs.rows.map((l) => l.status)).toEqual(["ok", "ok", "skipped"]);
  });
});

describe("database controls", () => {
  it("enforces maker-checker on approvals", async () => {
    const a = (await db.query<{ id: string }>(`select id from approvals where status = 'pending' limit 1`)).rows[0];
    const req = (await db.query<{ requested_by: string }>(`select requested_by from approvals where id = $1`, [a.id])).rows[0].requested_by;
    await expect(db.query(`update approvals set status = 'approved', decided_by = $2 where id = $1`, [a.id, req])).rejects.toThrow(/maker_checker/);
  });
  it("keeps the audit log append-only", async () => {
    await expect(db.query(`update audit_log set action = 'x'`)).rejects.toThrow(/append-only/);
    await expect(db.query(`delete from audit_log`)).rejects.toThrow(/append-only/);
  });
});
