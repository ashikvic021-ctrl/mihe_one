import { describe, expect, it } from "vitest";
import { can, ROLES, PERMISSIONS, type Permission } from "@/lib/auth/permissions";
import { navFor } from "@/lib/nav";
import { MODULES, DOMAINS } from "@/lib/modules";

describe("permission matrix", () => {
  it("only uses defined permissions", () => {
    for (const r of Object.values(ROLES)) for (const p of r.permissions) expect(PERMISSIONS).toHaveProperty(p);
  });
  it("keeps students isolated from staff records", () => {
    const staffOnly: Permission[] = ["students.view", "connect.view", "audit.view", "automate.view", "command.view", "governance.view"];
    for (const p of staffOnly) expect(can("student", p)).toBe(false);
  });
  it("restricts confidential wellbeing records to Student Success", () => {
    const holders = Object.entries(ROLES).filter(([, r]) => (r.permissions as readonly string[]).includes("students.confidential")).map(([k]) => k);
    expect(holders).toEqual(["student_success"]);
  });
  it("never gives executives confidential or finance-approval rights by default", () => {
    expect(can("executive", "students.confidential")).toBe(false);
    expect(can("executive", "approvals.finance")).toBe(false);
  });
  it("only shows a student the student workspace", () => {
    const items = navFor("student", ROLES.student.permissions).flatMap((g) => g.items.map((i) => i.href));
    expect(items.length).toBeGreaterThan(1);
    expect(items.every((h) => h.startsWith("/me"))).toBe(true);
  });
});

describe("module catalogue", () => {
  it("lists all 30 modules once, each in a known domain", () => {
    expect(MODULES.map((m) => m.no)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    const keys = new Set(DOMAINS.map((d) => d.key));
    for (const m of MODULES) expect(keys.has(m.domain)).toBe(true);
  });
});
