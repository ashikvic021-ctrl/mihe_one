# Information architecture

## Global chrome (every staff page)

- **Sidebar** grouped by domain, filtered by permission, collapsible (remembered per device).
- **Top bar:** universal search / command palette (Ctrl/⌘ K), theme switch (light-first, optional dark), notifications, signed-in person and role, sign out.
- **Toaster:** the result of every action is announced (also to screen readers).
- **Footer:** reminder that the build uses synthetic data.

## Page map (Stage 1)

| Route | Page | Who | Purpose |
|---|---|---|---|
| `/` | Command Centre | `command.view` | KPIs with definition/source/refresh, briefing, action centre, enrolments, funnel, workload, activity |
| `/me` | My MIHE | students | Own record, journey, fees, requests, "Ask MIHE", report a campus problem |
| `/tasks` | Tasks | staff | Mine / team / overdue / all / completed; create, start, complete |
| `/approvals` | Approval inbox | staff | Waiting / decided; approve or reject with note; maker-checker |
| `/intelligence` | MIHE Intelligence | staff | Grounded questions with sources |
| `/notifications` | Notifications | all | In-app notifications; simulated email/SMS labelled |
| `/admissions` | Admissions pipeline | `admissions.view` | Kanban by stage; confirm enrolment → onboarding |
| `/students`, `/students/[id]` | Student 360 | `students.view` | Search/filter; longitudinal record with field-level rules; raise concern; request refund |
| `/connect`, `/connect/[id]` | Service desk | `connect.view` (students: own cases) | Open / past SLA / resolved; log case; notes; status |
| `/finance` | Student finance | `students.finance` | Billed, collected, overdue |
| `/campus` | Assets & work orders | `campus.view` | Asset status, fault reporting, repair verification |
| `/governance` | Compliance & risk | `governance.view` | Obligations, risks, automated decision register, deadline scan |
| `/audit` | Audit trail | `audit.view` | Filterable append-only log |
| `/automate` | MIHE Automate | `automate.view` | Runs needing attention, run logs, retry, workflow catalogue, pause/resume, integrations |
| `/modules` | Module catalogue | staff | All 30 modules with honest status |
| `/login`, `/denied` | — | — | Sign in; access denied explanation |

## Planned pages (later releases)

Marketing CRM (leads, campaigns), agency 360 (from Agent Portal), application detail and assessment, offers and documents, timetable, curriculum, assessment and results, HR, procurement, safety incidents, policy library, BI report builder, visual workflow builder, AI studio. See [ROADMAP.md](ROADMAP.md).
