import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { ROLES } from "@/lib/auth/permissions";
import type { SessionUser } from "@/lib/auth/session";

// The portal service uses the app's own database module, so point it at a throwaway folder.
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "mihe-portal-"));

type Portal = typeof import("@/lib/services/portal");
type Db = typeof import("@/lib/db");
let portal: Portal;
let db: Db;
beforeAll(async () => {
  db = await import("@/lib/db");
  portal = await import("@/lib/services/portal");
  await db.getDb();
}, 120_000);

const alex: SessionUser = {
  id: "u-stu", full_name: "Alex Smith", email: "alex@student.demo.mihe.invalid", role: "student", title: "Student", department_id: null, student_id: "MIHE-260041",
  roleLabel: ROLES.student.label, workspace: ROLES.student.workspace, permissions: [...ROLES.student.permissions],
};
const adviser: SessionUser = { ...alex, id: "u-ssa", full_name: "Tom Alvarez", role: "student_success", student_id: null, permissions: [...ROLES.student_success.permissions] };
const n = async (sql: string, p: unknown[] = []) => (await db.one<{ n: number }>(sql, p))!.n;

describe("My MIHE portal", () => {
  it("builds the dashboard from the student's own record", async () => {
    const p = await portal.getPortal(alex);
    expect(p.stats.unitsPassed).toBe(15);
    expect(p.stats.gpa).toBeCloseTo(5.47, 2);
    expect(p.plan.filter((u) => u.status === "enrolled")).toHaveLength(4);
    expect(p.week).toBe(6);
    expect(p.holds).toHaveLength(1);
    expect(p.stats.unread).toBe(2);
    expect(p.stats.overdueCents).toBeGreaterThanOrEqual(4500);
  });

  it("refuses staff accounts: My MIHE is for the signed-in student only", async () => {
    await expect(portal.getPortal(adviser)).rejects.toThrow(/Only students/);
    await expect(portal.withdrawUnit(adviser, "ICT201")).rejects.toThrow(/Only students/);
  });

  it("blocks enrolment until the mandatory agreement is accepted, then enrols with prerequisite checks", async () => {
    await expect(portal.enrolNextPeriod(alex)).rejects.toThrow(/Complete this task first/);
    await portal.respondToTask(alex, "ST-1");
    expect(await n(`select count(*)::int n from audit_log where action = 'policy.agreement_accepted' and subject_id = 'MIHE-260041'`)).toBe(1);
    const r = await portal.enrolNextPeriod(alex);
    expect(r.units.sort()).toEqual(["ICT204", "ICT205", "ICT206", "ICT207"]);
  });

  it("refuses a class change that clashes, and accepts one that doesn't", async () => {
    await expect(portal.switchActivity(alex, "ICT202-TB")).rejects.toThrow(/clashes with your ICT201 tutorial/);
    await portal.switchActivity(alex, "ICT201-TB");
    const mine = await db.rows<{ activity_id: string }>(`select activity_id from class_registrations where student_id = 'MIHE-260041' and activity_id like 'ICT201-T%'`);
    expect(mine.map((m) => m.activity_id)).toEqual(["ICT201-TB"]);
  });

  it("withdraws from a unit, clears its classes and starts the Registry follow-up workflow", async () => {
    const timing = await portal.withdrawUnit(alex, "ICT203");
    expect(timing).toBe("after_census");
    expect(await n(`select count(*)::int n from class_registrations r join class_activities a on a.id = r.activity_id where r.student_id = 'MIHE-260041' and a.unit_code = 'ICT203'`)).toBe(0);
    expect(await n(`select count(*)::int n from tasks where title = 'Confirm unit withdrawal: Alex Smith from ICT203' and team = 'Registry'`)).toBe(1);
    expect(await n(`select count(*)::int n from notifications where recipient_id = 'u-stu' and title = 'You have withdrawn from ICT203'`)).toBe(1);
    await expect(portal.withdrawUnit(alex, "ICT203")).rejects.toThrow(/not enrolled/);
  });

  it("only lets personal and unit tasks be ticked off directly", async () => {
    await expect(portal.setTaskDone(alex, "ST-2", true)).rejects.toThrow(/action button/);
    await portal.setTaskDone(alex, "ST-3", true);
    const id = await portal.addPersonalTask(alex, "Print the lab report", "2027-01-05");
    expect(await n(`select count(*)::int n from student_tasks where id = $1 and student_id = 'MIHE-260041'`, [id])).toBe(1);
  });

  it("waitlists RSVPs past capacity and suggests support after two low check-ins", async () => {
    // EV-3 is full in the seed: Alex joins the waitlist instead of taking a seat.
    expect(await portal.toggleRsvp(alex, "EV-3")).toMatchObject({ going: true, waitlisted: true });
    expect((await portal.toggleRsvp(alex, "EV-3")).going).toBe(false);
    expect(await portal.toggleRsvp(alex, "EV-5")).toMatchObject({ going: true, waitlisted: false });
    expect((await portal.checkIn(alex, 2)).suggestSupport).toBe(false);
    expect((await portal.checkIn(alex, 1)).suggestSupport).toBe(true);
    expect((await portal.checkIn(alex, 4)).suggestSupport).toBe(false);
  });
});
