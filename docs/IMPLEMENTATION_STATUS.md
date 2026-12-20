# Implementation status — Stage 1 (20 Dec 2026)

## Working end to end (persisted, permission-checked, audited, tested)

- Role-based workspaces for 10 roles, server-side permission checks, demo sign-in, sign-out.
- Executive Command Centre: 8 governed KPIs (definition, source, refresh time, drill-down), briefing, action centre, enrolment trend, admissions funnel, team workload, recent activity.
- Universal search / command palette scoped by permission.
- Tasks (views, create, start, complete), approval inbox with maker-checker, notifications.
- MIHE Connect: service catalogue with SLAs, case logging (staff and students), routing, notes (internal/external), status changes, student notifications, sensitive categories.
- Student 360 and My MIHE: longitudinal timeline, progress, fees (restricted), cases, interventions with confidential redaction, academic concern, refund request.
- My MIHE student portal (Dec 2026, from the student portal blueprint): dashboard with next-up strip, action centre (mandatory tasks, holds), progress/GPA/fees/deadline KPIs, customisable widgets (hide/show, required widgets locked, saved per browser), digital ID card; study plan by trimester with prerequisite checks and self-enrolment gated by mandatory tasks, holds and load limit; unit withdrawal with census/last-withdrawal rules → `registry.unit_withdrawal` workflow; weekly timetable and class registration with clash and seat checks; results with assessment marks, GPA history and a what-if calculator; student tasks (mandatory, personal); announcements with read state; events with RSVP and capacity; private wellbeing check-in; fees view (no payments taken); help and requests. Schema in `db/migrations/0002_student_portal.sql`, data in `db/portal-seed.ts`.
- Admissions pipeline board with enrolment confirmation → onboarding workflow.
- Campus assets: QR-style fault reporting → work orders, repair verification.
- Governance: obligation register with evidence and status, deadline scan (idempotent per day), risk register, automated decision register, audit trail.
- MIHE Automate: 6 workflows, idempotent events, executions with step logs, approval pause/resume, failure parking and retry, pause/resume switches, integration health simulation.
- MIHE Intelligence (L1): 8 grounded question types with sources, permission-aware, audited.
- Module catalogue with honest status for all 30 modules.
- Interface redesign (Dec 2026): new design tokens and component library, institutional navigation with collapsible groups, compact header (breadcrumbs, quick-create, tasks, approvals, notifications, account menu, theme), contextual MIHE Intelligence side panel, operational DataTable (search, filters, sort, column visibility, density, selection, CSV export of visible rows), tabbed Student 360 with context panel, admissions board/table switch, Automation Studio workflow canvas, loading/error/not-found states, mobile navigation drawer. See [REDESIGN_STRATEGY.md](REDESIGN_STRATEGY.md) and [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

## Mocked or simulated (clearly labelled)

All integrations (Moodle, SIS, accounting, email, PRISMS); email/SMS notifications; SSO button; all data.

## Known gaps

- My MIHE: no online payment (needs an approved payment provider), widget layout is stored in the browser rather than the server, no drag-to-reorder or resize, no communities/chat, digital ID pattern is decorative (not a scannable pass), study plan units can't yet be moved between trimesters, staff screens for units/timetable/announcements/events are not built.

- Demo sign-in instead of SSO/MFA; no rate limiting; no CSP nonce.
- Roles are global (no campus/department scoping or delegations yet).
- Complaint and wellbeing categories share one `connect.sensitive` permission (category-level access arrives in R3).
- No REST/OpenAPI layer, no document vault, no visual workflow *editor* (the Automation Studio canvas is read-only), no timer/scheduled runner (deadline scan is triggered manually).
- Workflow definitions are versioned in place (no version history table yet).
- Charts are simple; BI module not started.
- Accessibility: axe-core (WCAG 2.2 A/AA rules) reports no violations on the main pages in light and dark themes; assistive-technology testing with real screen-reader users is still to do.
- Not yet built from the redesign brief (need data or service changes): campus switcher (services are not campus-scoped), server-stored shared saved views, bulk actions beyond CSV export, application detail and agent profile pages, workflow drafts/version history/simulation, autosave of drafts.
