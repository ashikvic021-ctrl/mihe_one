/**
 * MIHE ONE permission model (Stage 1).
 *
 * Every server action, page loader and search query checks a permission from this list on the
 * server. Hiding a link in the sidebar is a convenience, never the control.
 */
export const PERMISSIONS = {
  "command.view": "See the Executive Command Centre",
  "tasks.view_all": "See every team's tasks (not just your own and your team's)",
  "approvals.general": "Decide general operational approvals",
  "approvals.finance": "Decide financial approvals (refunds, commissions, expenditure)",
  "approvals.academic": "Decide academic approvals",
  "audit.view": "Read the institutional audit trail",
  "automate.view": "See workflows, executions and integrations",
  "automate.manage": "Enable, pause, retry and simulate workflows",
  "connect.view": "See service desk cases",
  "connect.manage": "Work on, assign and resolve service desk cases",
  "connect.sensitive": "See cases in sensitive (wellbeing, complaints) categories",
  "students.view": "See Student 360 records",
  "students.confidential": "See confidential support and wellbeing interventions",
  "students.finance": "See student fee accounts",
  "finance.request_refund": "Raise refund requests",
  "academic.raise_alert": "Raise academic progress alerts",
  "campus.view": "See campus assets and work orders",
  "campus.report_fault": "Report an asset fault",
  "governance.view": "See the compliance and risk registers",
  "governance.manage": "Update obligations and risks",
  "admissions.view": "See the admissions pipeline",
  "admissions.manage": "Confirm enrolments",
  "self.portal": "Use the student self-service portal (own records only)",
} as const;

export type Permission = keyof typeof PERMISSIONS;

export const ROLES = {
  executive: {
    label: "Executive leadership",
    workspace: "Executive",
    permissions: [
      "command.view", "tasks.view_all", "approvals.general", "audit.view", "automate.view",
      "connect.view", "students.view", "students.finance", "campus.view", "governance.view", "admissions.view",
    ],
  },
  operations_manager: {
    label: "Campus & operations manager",
    workspace: "Operations",
    permissions: [
      "command.view", "tasks.view_all", "approvals.general", "automate.view", "connect.view", "connect.manage",
      "campus.view", "campus.report_fault", "governance.view", "students.view",
    ],
  },
  admissions_officer: {
    label: "Admissions & marketing",
    workspace: "Admissions",
    permissions: ["admissions.view", "admissions.manage", "students.view", "connect.view", "campus.report_fault"],
  },
  student_success: {
    label: "Student success adviser",
    workspace: "Student success",
    permissions: [
      "students.view", "students.confidential", "connect.view", "connect.manage", "connect.sensitive",
      "academic.raise_alert", "campus.report_fault",
    ],
  },
  finance_officer: {
    label: "Finance & accounts",
    workspace: "Finance",
    permissions: ["students.view", "students.finance", "finance.request_refund", "approvals.finance", "connect.view", "campus.report_fault"],
  },
  compliance_officer: {
    label: "Compliance & quality",
    workspace: "Governance",
    permissions: ["governance.view", "governance.manage", "audit.view", "automate.view", "students.view", "admissions.view", "campus.report_fault", "connect.view", "connect.manage", "connect.sensitive"],
  },
  lecturer: {
    label: "Lecturer",
    workspace: "Teaching",
    permissions: ["students.view", "academic.raise_alert", "campus.report_fault"],
  },
  it_facilities: {
    label: "IT & facilities",
    workspace: "Campus",
    permissions: ["campus.view", "campus.report_fault", "connect.view", "connect.manage", "automate.view"],
  },
  system_admin: {
    label: "System administrator",
    workspace: "Platform",
    permissions: ["automate.view", "automate.manage", "audit.view", "campus.view", "campus.report_fault", "governance.view"],
  },
  student: {
    label: "Student",
    workspace: "My MIHE",
    permissions: ["self.portal", "campus.report_fault"],
  },
} as const satisfies Record<string, { label: string; workspace: string; permissions: readonly Permission[] }>;

export type Role = keyof typeof ROLES;

export function isRole(value: string): value is Role {
  return Object.prototype.hasOwnProperty.call(ROLES, value);
}

export function permissionsFor(role: Role): ReadonlySet<Permission> {
  return new Set<Permission>(ROLES[role].permissions);
}

export function can(role: Role, permission: Permission): boolean {
  return (ROLES[role].permissions as readonly Permission[]).includes(permission);
}
