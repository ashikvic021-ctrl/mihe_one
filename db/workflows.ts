import type { Step } from "@/lib/workflow/engine";

/** The initial MIHE Automate workflow catalogue (docs/WORKFLOW_CATALOGUE.md). */
export const WORKFLOWS: {
  id: string;
  name: string;
  description: string;
  trigger_event: string;
  automation_level: "L1" | "L2" | "L3" | "L4";
  owner_department: string;
  steps: Step[];
}[] = [
  {
    id: "connect.case_triage",
    name: "Service request triage",
    description: "Acknowledges a new MIHE Connect case, routes it to the owning team with an SLA task and alerts the operations manager when it is urgent.",
    trigger_event: "case.created",
    automation_level: "L3",
    owner_department: "student-services",
    steps: [
      { type: "notify", to: "{{payload.student_user_id}}", channel: "email_simulated", title: "We received your request {{payload.case_number}}", body: "Hi {{payload.student_name}}, your request \"{{payload.subject}}\" is with {{payload.team}}. We aim to respond within {{payload.sla_hours}} hours."},
      { type: "create_task", title: "Respond to {{payload.case_number}}: {{payload.subject}}", detail: "Service desk case routed by category {{payload.category}}.", team: "{{payload.team}}", priority: "normal", due_in_hours: 24},
      { type: "notify", to: "u-ops", channel: "in_app", title: "Urgent case {{payload.case_number}}", body: "{{payload.subject}} — routed to {{payload.team}}.", when: { path: "payload.priority", equals: "urgent" } },
    ],
  },
  {
    id: "finance.refund_approval",
    name: "Refund request (maker-checker)",
    description: "Routes a refund request to a finance approver who is not the requester. Only after approval is a processing task created for the accounting system, which stays the ledger of record.",
    trigger_event: "refund.requested",
    automation_level: "L4",
    owner_department: "finance",
    steps: [
      { type: "request_approval", kind: "refund", title: "Refund {{payload.amount_display}} to {{payload.student_name}}", detail: "Reason: {{payload.reason}}", required_permission: "approvals.finance"},
      { type: "create_task", title: "Process approved refund for {{payload.student_name}} in the accounting system", team: "Finance", priority: "high", due_in_hours: 48},
      { type: "notify", to: "{{payload.student_user_id}}", channel: "email_simulated", title: "Your refund has been approved", body: "Your refund of {{payload.amount_display}} has been approved and will be processed within 5 business days."},
    ],
  },
  {
    id: "success.academic_alert",
    name: "Academic progress alert",
    description: "Turns a lecturer's concern into a supportive follow-up task for the student's adviser. It never changes enrolment, CoE or grades.",
    trigger_event: "academic.alert.created",
    automation_level: "L3",
    owner_department: "student-success",
    steps: [
      { type: "create_task", title: "Supportive outreach: {{payload.student_name}}", detail: "Concern raised by {{payload.raised_by_name}}: {{payload.concern}}. Check the data and the student's circumstances before contacting them.", assignee: "{{payload.adviser_id}}", team: "Student Success", priority: "high", due_in_hours: 72},
      { type: "notify", to: "{{payload.adviser_id}}", channel: "in_app", title: "New academic alert for {{payload.student_name}}", body: "{{payload.concern}}"},
    ],
  },
  {
    id: "admissions.enrolment_onboarding",
    name: "Enrolment → onboarding",
    description: "When an enrolment is confirmed: syncs the learning platform (mocked Moodle), assigns onboarding tasks to Registry and IT and welcomes the student.",
    trigger_event: "enrolment.confirmed",
    automation_level: "L3",
    owner_department: "admissions",
    steps: [
      { type: "integration", integration: "moodle", operation: "Enrol {{payload.applicant_name}} in {{payload.programme_code}} units"},
      { type: "create_task", title: "Issue student ID card: {{payload.applicant_name}}", team: "Registry", priority: "normal", due_in_hours: 72},
      { type: "create_task", title: "Provision accounts and MFA: {{payload.applicant_name}}", team: "IT", priority: "normal", due_in_hours: 48},
      { type: "notify", to: "team:Student Success", channel: "in_app", title: "New student to welcome: {{payload.applicant_name}}", body: "{{payload.programme_code}} — book an orientation check-in."},
      { type: "notify", to: "{{payload.applicant_email}}", channel: "email_simulated", title: "Welcome to MIHE", body: "Your enrolment is confirmed. Orientation details and your login will follow."},
    ],
  },
  {
    id: "campus.asset_fault",
    name: "QR asset fault → work order",
    description: "A fault reported by QR code marks the asset as faulty and creates a work order for IT & Facilities with an SLA.",
    trigger_event: "asset.fault.reported",
    automation_level: "L3",
    owner_department: "campus",
    steps: [
      { type: "set_asset_status", asset: "{{payload.asset_id}}", status: "fault"},
      { type: "create_task", title: "Work order: {{payload.asset_name}} in {{payload.room_name}}", detail: "Reported by {{payload.reported_by_name}}: {{payload.description}}", team: "IT & Facilities", priority: "high", due_in_hours: 24},
    ],
  },
  {
    id: "governance.deadline_reminder",
    name: "Compliance deadline reminder",
    description: "Scheduled daily: for each obligation due within 30 days, creates a task for its owner (once per obligation per day).",
    trigger_event: "compliance.deadline.approaching",
    automation_level: "L3",
    owner_department: "governance",
    steps: [
      { type: "create_task", title: "Compliance deadline in {{payload.days_left}} days: {{payload.title}}", detail: "Source: {{payload.source}}. Upload evidence and update the status in the obligation register.", assignee: "{{payload.owner_id}}", team: "Governance", priority: "high", due_in_hours: 72},
    ],
  },
  {
    id: "registry.unit_withdrawal",
    name: "Unit withdrawal follow-up",
    description: "When a student withdraws from a unit in My MIHE: Registry checks the record and fee adjustment, and the student gets a confirmation. It never changes fees or grades by itself.",
    trigger_event: "enrolment.unit_withdrawn",
    automation_level: "L3",
    owner_department: "academic",
    steps: [
      { type: "create_task", title: "Confirm unit withdrawal: {{payload.student_name}} from {{payload.unit_code}}", detail: "Withdrawn in My MIHE {{payload.timing}}. Check the record, the fee adjustment and any visa study-load impact.", team: "Registry", priority: "normal", due_in_hours: 48 },
      { type: "notify", to: "{{payload.student_user_id}}", channel: "in_app", title: "You have withdrawn from {{payload.unit_code}}", body: "Registry will confirm your record and any fee adjustment within 2 business days." },
    ],
  },
];
