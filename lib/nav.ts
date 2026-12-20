import type { Permission } from "@/lib/auth/permissions";

export type NavItem = { href: string; label: string; icon: string; permission?: Permission; studentOnly?: boolean; staffOnly?: boolean };
export type NavGroup = { label: string; items: NavItem[] };

/**
 * Institutional navigation. Groups follow how MIHE is organised, not how the code is.
 * Only routes that exist appear: Academic Operations and Human Resources join when their modules ship
 * (see lib/modules.ts), so the sidebar never links to an empty page.
 */
export const NAV: NavGroup[] = [
  { label: "My MIHE", items: [
    { href: "/me", label: "Dashboard", icon: "home", studentOnly: true },
    { href: "/me/tasks", label: "Tasks", icon: "check", studentOnly: true },
    { href: "/me/news", label: "Announcements", icon: "megaphone", studentOnly: true },
  ] },
  { label: "My study", items: [
    { href: "/me/study", label: "Study plan", icon: "graduation", studentOnly: true },
    { href: "/me/timetable", label: "Timetable", icon: "calendar", studentOnly: true },
    { href: "/me/results", label: "Results", icon: "chart", studentOnly: true },
  ] },
  { label: "My records", items: [
    { href: "/me/fees", label: "Fees", icon: "wallet", studentOnly: true },
  ] },
  { label: "Campus life", items: [
    { href: "/me/events", label: "Events", icon: "ticket", studentOnly: true },
    { href: "/me/help", label: "Help and requests", icon: "life-buoy", studentOnly: true },
  ] },
  { label: "Overview", items: [
    { href: "/", label: "Command Centre", icon: "gauge", permission: "command.view" },
    { href: "/tasks", label: "Tasks", icon: "check", staffOnly: true },
    { href: "/approvals", label: "Approvals", icon: "stamp", staffOnly: true },
  ] },
  { label: "Growth & Admissions", items: [{ href: "/admissions", label: "Admissions", icon: "user-plus", permission: "admissions.view" }] },
  { label: "Student Management", items: [{ href: "/students", label: "Students", icon: "graduation", permission: "students.view" }] },
  { label: "Student Services", items: [{ href: "/connect", label: "Service desk", icon: "life-buoy", permission: "connect.view" }] },
  { label: "Finance", items: [{ href: "/finance", label: "Student finance", icon: "wallet", permission: "students.finance" }] },
  { label: "Campus Operations", items: [{ href: "/campus", label: "Assets & work orders", icon: "building", permission: "campus.view" }] },
  { label: "Compliance & Governance", items: [
    { href: "/governance", label: "Compliance & risk", icon: "shield", permission: "governance.view" },
    { href: "/audit", label: "Audit trail", icon: "scroll", permission: "audit.view" },
  ] },
  { label: "Automation", items: [{ href: "/automate", label: "Automation Studio", icon: "workflow", permission: "automate.view" }] },
  { label: "Intelligence", items: [{ href: "/intelligence", label: "MIHE Intelligence", icon: "sparkles", staffOnly: true }] },
  { label: "Settings", items: [{ href: "/modules", label: "Modules", icon: "grid", staffOnly: true }] },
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

export const isActive = (href: string, pathname: string) => (href === "/" || href === "/me" ? pathname === href : pathname === href || pathname.startsWith(href + "/"));
