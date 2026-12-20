# Module catalogue

_Generated from `lib/modules.ts` by `npm run docs`. Status is honest: "live" means a working, persisted, permission-checked and audited slice exists; it does not mean the module is complete._

## MIHE Command — Executive management

| # | Module | Status | Release | Scope in this build |
|---|---|---|---|---|
| 01 | Executive Command Centre | ✅ Stage 1 live | R1 | Governed KPIs with definitions and sources, exception centre, team performance, briefing. |
| 03 | Strategy, Projects & Performance | ⚪ Planned | R4 | Strategic plans, projects, milestones, action registers. |

## MIHE Growth — Marketing, agents and admissions

| # | Module | Status | Release | Scope in this build |
|---|---|---|---|---|
| 04 | Marketing CRM | ⚪ Planned | R2 | Leads, enquiries, campaigns, attribution. |
| 05 | Education Agent & Partnership CRM | 🟡 Foundation | R2 | Agency register and review dates here; applications, referee checks and agreements run in the existing MIHE Agent Portal, to be connected. |
| 06 | Admissions & Applications | 🟡 Foundation | R2 | Pipeline view and enrolment confirmation that triggers onboarding. Assessment, offers and documents are Release 2. |
| 07 | Communications Centre | 🟡 Foundation | R2 | Notification engine (in-app; email/SMS simulated only). Templates and campaigns are Release 2. |

## MIHE Academic — Academic and student administration

| # | Module | Status | Release | Scope in this build |
|---|---|---|---|---|
| 08 | Student Information Management | ✅ Stage 1 live | R3 | Student 360 with field-level permissions; the approved SIS stays authoritative. |
| 09 | Orientation & Onboarding | 🟡 Foundation | R3 | Enrolment → onboarding workflow (tasks, mocked Moodle sync, welcome). |
| 10 | Curriculum & Course Management | 🟡 Foundation | R3 | Units, prerequisites and per-student study plans (synthetic BIT course) behind My MIHE self-enrolment. Staff course management, versions and accreditation are Release 3. |
| 11 | Timetable & Scheduling | 🟡 Foundation | R3 | Class activities, student class registration with clash and seat checks in My MIHE. Staff scheduling, rooms optimisation and exams are Release 3. |
| 12 | LMS (Moodle) Integration | 🟡 Foundation | R3 | Mock adapter with health and failure handling; real Moodle web services later. |
| 13 | Assessment & Examinations | 🟡 Foundation | R3 | Assessment items, weights, marks and GPA shown to students. Moderation, results approval and integrity cases are Release 3. |
| 14 | Academic Progress & Retention | ✅ Stage 1 live | R3 | Lecturer alerts → adviser outreach tasks. Never automatic penalties. |
| 15 | Graduation & Alumni | ⚪ Planned | R5 | Eligibility, documents, verification, alumni. |

## MIHE Connect — Student services

| # | Module | Status | Release | Scope in this build |
|---|---|---|---|---|
| 16 | MIHE Connect Service Management | ✅ Stage 1 live | R1 | Service catalogue, cases, routing, SLAs, notes, student-visible progress. |
| 17 | Wellbeing & Accessibility | 🟡 Foundation | R3 | Sensitive case categories and confidential interventions with separate permissions. |
| 18 | Library & Academic Skills | ⚪ Planned | R3 | Workshops, appointments, resources. |
| 19 | Careers & Community | 🟡 Foundation | R5 | Campus events with RSVP, capacity and waitlists, student communities (join, post, react) and study space booking in My MIHE. Internships, mentoring and staff club management are Release 5. |
| 20 | Complaints, Appeals & Feedback | 🟡 Foundation | R3 | Restricted complaint category routed to Governance. Full procedure Release 3. |

## MIHE Corporate — Finance, HR and procurement

| # | Module | Status | Release | Scope in this build |
|---|---|---|---|---|
| 21 | Student Finance | 🟡 Foundation | R4 | Fee accounts, overdue view, refund requests with maker-checker approval. |
| 22 | Corporate Finance & Procurement | 🟡 Foundation | R4 | Procurement approvals through the shared approval inbox. |
| 23 | Human Resources & Workforce | ⚪ Planned | R4 | Staff records, leave, qualifications, payroll integration. |

## MIHE Campus — Campus operations

| # | Module | Status | Release | Scope in this build |
|---|---|---|---|---|
| 24 | Campus, Assets & Facilities | ✅ Stage 1 live | R4 | Asset register, QR fault reporting → work orders, repair verification. |
| 25 | Safety, Security & Incidents | ⚪ Planned | R4 | Incidents, visitors, hazards, emergencies. |
| 26 | IT Service Management | 🟡 Foundation | R4 | IT & account access category in MIHE Connect; device inventory later. |

## MIHE Governance — Compliance, quality and risk

| # | Module | Status | Release | Scope in this build |
|---|---|---|---|---|
| 27 | Compliance & Quality Assurance | ✅ Stage 1 live | R1 | Obligation register, evidence counts, automated deadline reminders. |
| 28 | Policy & Records Management | ⚪ Planned | R4 | Controlled documents, versions, retention. |
| 29 | Risk, Audit & Governance | ✅ Stage 1 live | R1 | Risk register with heat scoring; immutable audit trail; automated decision register. |

## MIHE Automate — Workflow automation

| # | Module | Status | Release | Scope in this build |
|---|---|---|---|---|
| 30 | MIHE Automate & AI Studio | ✅ Stage 1 live | R1 | Event-driven workflow engine, approvals, retries, idempotency, pause switches, integration health. Visual builder and AI copilots later. |

## MIHE Intelligence — AI and analytics

| # | Module | Status | Release | Scope in this build |
|---|---|---|---|---|
| 02 | Business Intelligence & Reporting | ⚪ Planned | R5 | Custom reports, cohort analytics, scheduled reports. |

**Totals:** 8 live · 14 foundation · 8 planned.
