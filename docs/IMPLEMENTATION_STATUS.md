# Implementation status — Stage 1 (20 Dec 2026)

## Working end to end (persisted, permission-checked, audited, tested)

- Role-based workspaces for 10 roles, server-side permission checks, demo sign-in, sign-out.
- Executive Command Centre: 8 governed KPIs (definition, source, refresh time, drill-down), briefing, action centre, enrolment trend, admissions funnel, team workload, recent activity.
- Universal search / command palette scoped by permission.
- Tasks (views, create, start, complete), approval inbox with maker-checker, notifications.
- MIHE Connect: service catalogue with SLAs, case logging (staff and students), routing, notes (internal/external), status changes, student notifications, sensitive categories.
- Student 360 and My MIHE: longitudinal timeline, progress, fees (restricted), cases, interventions with confidential redaction, academic concern, refund request.
- Admissions pipeline board with enrolment confirmation → onboarding workflow.
- Campus assets: QR-style fault reporting → work orders, repair verification.
- Governance: obligation register with evidence and status, deadline scan (idempotent per day), risk register, automated decision register, audit trail.
- MIHE Automate: 6 workflows, idempotent events, executions with step logs, approval pause/resume, failure parking and retry, pause/resume switches, integration health simulation.
- MIHE Intelligence (L1): 8 grounded question types with sources, permission-aware, audited.
- Module catalogue with honest status for all 30 modules.

## Mocked or simulated (clearly labelled)

All integrations (Moodle, SIS, accounting, email, PRISMS); email/SMS notifications; SSO button; all data.

## Known gaps

- Demo sign-in instead of SSO/MFA; no rate limiting; no CSP nonce.
- Roles are global (no campus/department scoping or delegations yet).
- Complaint and wellbeing categories share one `connect.sensitive` permission (category-level access arrives in R3).
- No REST/OpenAPI layer, no document vault, no visual workflow builder, no timer/scheduled runner (deadline scan is triggered manually).
- Workflow definitions are versioned in place (no version history table yet).
- Charts are simple; BI module not started.
- Accessibility not yet audited with automated tools or assistive-technology testing.
