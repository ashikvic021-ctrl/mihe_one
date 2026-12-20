import type { Permission } from "@/lib/auth/permissions";

export type NavItem = { href: string; label: string; icon: string; permission?: Permission; studentOnly?: boolean; staffOnly?: boolean };
export type NavGroup = { label: string; items: NavItem[] };

export const NAV: NavGroup[] = [
  { label: "Workspace", items: [
    { href: "/", label: "Command Centre", icon: "gauge", permission: "command.view" },
    { href: "/me", label: "My MIHE", icon: "home", studentOnly: true },
    { href: "/tasks", label: "My tasks", icon: "check", staffOnly: true },
    { href: "/approvals", label: "Approvals", icon: "stamp", staffOnly: true },
    { href: "/intelligence", label: "MIHE Intelligence", icon: "sparkles", staffOnly: true },
  ] },
  { label: "Growth", items: [{ href: "/admissions", label: "Admissions", icon: "user-plus", permission: "admissions.view" }] },
  { label: "Academic", items: [{ href: "/students", label: "Student 360", icon: "graduation", permission: "students.view" }] },
  { label: "Connect", items: [{ href: "/connect", label: "Service desk", icon: "life-buoy", permission: "connect.view" }] },
  { label: "Corporate", items: [{ href: "/finance", label: "Student finance", icon: "wallet", permission: "students.finance" }] },
  { label: "Campus", items: [{ href: "/campus", label: "Assets & work orders", icon: "building", permission: "campus.view" }] },
  { label: "Governance", items: [
    { href: "/governance", label: "Compliance & risk", icon: "shield", permission: "governance.view" },
    { href: "/audit", label: "Audit trail", icon: "scroll", permission: "audit.view" },
  ] },
  { label: "Platform", items: [
    { href: "/automate", label: "MIHE Automate", icon: "workflow", permission: "automate.view" },
    { href: "/modules", label: "Module catalogue", icon: "grid", staffOnly: true },
  ] },
];

export function navFor(role: string, permissions: readonly string[]): NavGroup[] {
  return NAV.map((g) => ({
    ...g,
    items: g.items.filter((i) => {
      if (i.studentOnly) return role === "student";
      if (i.staffOnly && role === "student") return false;
      return !i.permission || permissions.includes(i.permission);
    }),
  })).filter((g) => g.items.length > 0);
}
