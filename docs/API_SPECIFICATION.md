# API specification (Stage 1)

Stage 1 exposes mutations as **Next.js server actions** (`app/actions.ts`). Each validates input with Zod, checks a permission on the server and returns `{ ok, message }`. A versioned REST API with an OpenAPI document is planned for Release 2 (for the Agent Portal, Moodle callbacks and payment webhooks); it will call the same services.

## Server actions

| Action | Permission | Effect |
|---|---|---|
| `signIn` / `signOut` | demo sign-in enabled | Starts/ends the signed session (audited) |
| `searchAction(q)` | any signed-in user | Permission-scoped universal search |
| `createTaskAction`, `setTaskStatusAction` | staff (own/team tasks; `tasks.view_all`) | Task lifecycle |
| `decideApprovalAction` | approval's permission, not the requester | Approve/reject; resumes the waiting workflow |
| `createCaseAction` | student (own) or `connect.manage` | Logs a case and publishes `case.created` |
| `addCaseNoteAction`, `setCaseStatusAction` | case visibility + `connect.manage` (students may reply) | Notes, status, student notification |
| `raiseAlertAction` | `academic.raise_alert` | Publishes `academic.alert.created` |
| `requestRefundAction` | `finance.request_refund` | Publishes `refund.requested` (approval required) |
| `confirmEnrolmentAction` | `admissions.manage` | Accepted → enrolled; publishes `enrolment.confirmed` |
| `reportFaultAction` | `campus.report_fault` | Publishes `asset.fault.reported` |
| `markRepairedAction` | IT & Facilities or Operations | Asset operational, work orders closed |
| `updateObligationAction` | `governance.manage` | Status/evidence count |
| `runDeadlineScanAction` | `governance.manage` or `automate.manage` | Publishes `compliance.deadline.approaching` per obligation (once per day) |
| `toggleWorkflowAction`, `toggleIntegrationAction`, `retryExecutionAction` | `automate.manage` | Pause/resume, simulated outage, retry |
| `askAction(question)` | staff | MIHE Intelligence answer (audited) |

## Institutional events

| Event | Published by | Payload (main fields) |
|---|---|---|
| `case.created` | MIHE Connect | case_number, subject, category, team, sla_hours, priority, student_name, student_user_id |
| `refund.requested` | Student finance | student_name, amount_cents, amount_display, reason, requested_by |
| `academic.alert.created` | Student 360 | student_name, adviser_id, raised_by_name, concern |
| `enrolment.confirmed` | Admissions | applicant_name, applicant_email, programme_code |
| `asset.fault.reported` | Campus / My MIHE | asset_id, asset_name, room_name, reported_by_name, description |
| `compliance.deadline.approaching` | Daily scan | title, source, owner_id, days_left |

Every payload also carries `subject_type` and `subject_id`. Each event has an idempotency key; publishing the same key twice is a no-op.
