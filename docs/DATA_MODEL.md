# Data model

Source: `db/migrations/0001_foundation.sql` (PostgreSQL 17 compatible).

| Domain | Tables | Notes |
|---|---|---|
| Organisation | `campuses`, `departments`, `rooms` | Approved campus capacity drives the capacity KPI. |
| Identity | `users` | Role is one of the roles in `lib/auth/permissions.ts`; students link to `students` via `student_id`. |
| Academic | `programmes`, `students`, `applications` | `students.academic_standing` is an adviser-reviewed signal. The SIS stays authoritative for official enrolments/results once integrated. |
| Agents | `agencies` | Register and review dates only; the Agent Portal holds applications, referees and agreements today. |
| Finance | `invoices` | Mirrors fee schedules; accounting system is the ledger of record. |
| Support | `support_interventions` (confidential flag), `cases`, `case_notes`, `service_categories` (SLA, sensitive) | Confidential text is redacted in queries for roles without `students.confidential`. |
| Shared | `tasks`, `approvals`, `notifications`, `activities`, `audit_log` | `approvals_maker_checker` CHECK; `audit_log` append-only trigger. |
| Automation | `events` (unique idempotency key), `workflow_definitions` (versioned JSON steps), `workflow_executions` (unique workflow+event), `workflow_step_logs`, `integrations` | |
| Campus | `assets` | QR fault reports update status and create work orders (tasks with `subject_type = 'asset'`). |
| Governance | `obligations`, `risks`, `automated_decisions` | Automated decision register supports Privacy Act transparency from 10 Dec 2026. |

## Record conventions

- Human-readable identifiers where people use them (`MIHE-260041`, `MC-1001`, `APP-0001`, `OB-01`, `RK-01`); UUIDs for internal records.
- Every important change writes an `audit_log` entry in the same transaction.
- Generic links use `subject_type` + `subject_id` (tasks, approvals, activities, audit) so shared services work across all modules.

## Planned additions

Person (separate from student/user), organisation contacts, leads, offers, enrolments per unit, results, fee schedules, payments references, refund requests as first-class records, documents vault, policy versions, workflow versions table, delegations, role assignments with scopes (campus/department) for ABAC.
