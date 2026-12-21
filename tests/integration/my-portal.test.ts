import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { ROLES } from "@/lib/auth/permissions";
import type { SessionUser } from "@/lib/auth/session";

// The services use the app's own database module, so point it at a throwaway folder.
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "mihe-my-portal-"));

type My = typeof import("@/lib/services/my-portal");
type Db = typeof import("@/lib/db");
let my: My;
let db: Db;
beforeAll(async () => {
  db = await import("@/lib/db");
  my = await import("@/lib/services/my-portal");
  await db.getDb();
}, 120_000);

const alex: SessionUser = {
  id: "u-stu", full_name: "Alex Smith", email: "alex@student.demo.mihe.invalid", role: "student", title: "Student", department_id: null, student_id: "MIHE-260041",
  roleLabel: ROLES.student.label, workspace: ROLES.student.workspace, permissions: [...ROLES.student.permissions],
};
const adviser: SessionUser = { ...alex, id: "u-ssa", full_name: "Tom Alvarez", role: "student_success", student_id: null, permissions: [...ROLES.student_success.permissions] };
const n = async (sql: string, p: unknown[] = []) => (await db.one<{ n: number }>(sql, p))!.n;

describe("My MIHE combined portal", () => {
  it("builds the Base44-shaped data from the student's own record", async () => {
    const d = await my.getMyPortal(alex);
    expect(d.student.student_id).toBe("MIHE-260041");
    expect(d.student.preferred_name).toBe("Alex");
    expect(d.units).toHaveLength(24);
    expect(d.units.filter((u) => u.status === "enrolled").map((u) => u.code).sort()).toEqual(["BUS210", "ICT201", "ICT202", "ICT203"]);
    expect(d.classes.every((c) => d.classOptions.some((o) => o.id === c.id && o.mine))).toBe(true);
    expect(d.communities).toHaveLength(5);
    expect(d.forms.some((f) => f.form_name === "Special consideration" && f.status === "More information needed")).toBe(true);
    expect(d.events.find((e) => e.id === "EV-3")!.going).toBe(30);
    expect(d.period.week).toBe(6);
    expect(d.planPeriods[0].id).toBe("2027-T1");
    expect(d.widgetLayout.length).toBeGreaterThan(10);
  });

  it("refuses staff accounts", async () => {
    await expect(my.getMyPortal(adviser)).rejects.toThrow(/Only students/);
    await expect(my.recordDemoPayment(adviser, ["INV-260041-LIB"])).rejects.toThrow(/Only students/);
  });

  it("saves contact details and completes the census details task", async () => {
    expect((await my.updateProfile(alex, { mobile: "0400 111 222" })).confirmedTask).toBe(true);
    expect(await n(`select count(*)::int n from student_tasks where id = 'ST-2' and completed_at is not null`)).toBe(1);
    expect((await my.getMyPortal(alex)).student.mobile).toBe("0400 111 222");
  });

  it("checks prerequisites and the four-unit load when moving a planned unit", async () => {
    await expect(my.movePlannedUnit(alex, "ICT301", "2027-T1")).rejects.toThrow(/already has 4 units/);
    await expect(my.movePlannedUnit(alex, "ICT207", "2027-T2")).resolves.toBe("Trimester 2, 2027");
    await expect(my.movePlannedUnit(alex, "ICT204", "2027-T2")).rejects.toThrow(/ICT301 needs ICT204 first/);
    await expect(my.movePlannedUnit(alex, "ICT207", "2025-T1")).rejects.toThrow(/upcoming trimester/);
  });

  it("only swaps units before census", async () => {
    await expect(my.swapUnit(alex, "ICT201", "ICT204")).rejects.toThrow(/Census has passed/);
  });

  it("books and cancels study spaces, refusing full and drop-in rooms", async () => {
    expect((await my.toggleSpaceBooking(alex, "SS-1")).booked).toBe(true);
    expect((await my.toggleSpaceBooking(alex, "SS-1")).booked).toBe(false);
    await expect(my.toggleSpaceBooking(alex, "SS-2")).rejects.toThrow(/full/);
    await expect(my.toggleSpaceBooking(alex, "SS-3")).rejects.toThrow(/drop-in/);
  });

  it("records a demo payment, issues a receipt and clears the library hold", async () => {
    const r = await my.recordDemoPayment(alex, ["INV-260041-LIB"]);
    expect(r.total).toBe(4500);
    expect(r.holdsCleared).toBe(1);
    expect(await n(`select count(*)::int n from receipts where number = $1 and channel like 'Demo checkout%'`, [r.number])).toBe(1);
    expect(await n(`select count(*)::int n from audit_log where action = 'finance.demo_payment_recorded'`)).toBe(1);
    await expect(my.recordDemoPayment(alex, ["INV-260041-LIB"])).rejects.toThrow(/unpaid/);
  });

  it("sends forms to the right team as Connect cases, and replies move them back to review", async () => {
    const r = await my.submitForm(alex, "Payment plan", "Could I split next trimester's tuition into three instalments?");
    expect(r.team).toBe("Finance");
    expect(await n(`select count(*)::int n from cases where number = $1 and category_id = 'fees' and student_id = 'MIHE-260041'`, [r.number])).toBe(1);
    const waiting = (await my.getMyPortal(alex)).forms.find((f) => f.status === "More information needed")!;
    await my.replyToForm(alex, waiting.id, "Medical certificate attached.");
    expect((await my.getMyPortal(alex)).forms.find((f) => f.id === waiting.id)!.status).toBe("In review");
    await expect(my.submitForm(alex, "Not a form", "x")).rejects.toThrow(/Choose a form/);
  });

  it("only lets members post, and toggles reactions", async () => {
    await expect(my.postToCommunity(alex, "CM-4", "Hello")).rejects.toThrow(/Join the community/);
    await my.joinCommunity(alex, "CM-4");
    await my.postToCommunity(alex, "CM-4", "Hello from Preston");
    expect(await n(`select count(*)::int n from community_posts where community_id = 'CM-4' and author_label = 'Alex S.'`)).toBe(1);
    expect(await my.toggleReaction(alex, "CP-1")).toBe(true);
    expect(await my.toggleReaction(alex, "CP-1")).toBe(false);
  });

  it("keeps preferences, stars and messages on the student's own record", async () => {
    expect(await my.toggleStar(alex, "results")).toBe(true);
    await expect(my.toggleStar(alex, "nope")).rejects.toThrow(/Unknown link/);
    await my.sendMessage(alex, "CV-1", "Thanks, could we talk on Monday?");
    const d = await my.getMyPortal(alex);
    expect(d.student.starred_links).toContain("results");
    expect(d.conversations.find((c) => c.id === "CV-1")).toMatchObject({ unread: 0, last_message: "Thanks, could we talk on Monday?" });
    await my.markNotificationsRead(alex);
    expect((await my.getMyPortal(alex)).notifications.every((x) => x.read)).toBe(true);
  });
});
