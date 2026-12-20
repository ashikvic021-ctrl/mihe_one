# Roadmap

Indicative; MIHE confirms priorities, staffing and budget. Each release ends with UAT, permission testing, accessibility checks, backup restore test and owner sign-off.

| Release | Window | Scope | Status |
|---|---|---|---|
| **R1 — Foundation** | Months 1–3 | Identity & permissions, organisation, design system, data model, shared tasks/approvals/notifications, audit, Command Centre, service desk, compliance & risk registers, workflow engine | **Stage 1 built** (this repo). Remaining: SSO/MFA, scoped roles, REST API, production infrastructure |
| R2 — Growth & admissions | Months 2–4 | Marketing CRM, connect Agent Portal (agency 360, referee checks, agreements), admissions processing, documents & e-signature, offers, fee calculation, enrolment handover | Planned |
| R3 — Student & academic | Months 4–7 | Student 360 on SIS + Moodle, student portal, orientation, early alerts, timetabling, wellbeing case management, complaints procedure | Foundations exist |
| R4 — Enterprise operations | Months 5–9 | Finance integration, procurement & commissions, assets & maintenance plans, cleaning, HR, safety & incidents, policy library, reporting | Foundations exist |
| R5 — Intelligent institution | Months 7–12+ | AI gateway and specialist assistants (L2–L4), visual workflow builder, predictive analytics, process mining, verifiable credentials, digital twin data, cross-campus | Planned |

## Next steps proposed

1. MIHE review of Stage 0/1 (this build) and the open decisions below.
2. Stand up a private demo environment with synthetic data.
3. Start R1 hardening (SSO/MFA, scoped roles, REST API) and R2 Agent Portal connection.

## Decisions needed from MIHE

- Identity provider (Entra ID?) and hosting (Azure vs AWS).
- Current SIS, accounting system and LMS versions/APIs.
- Final department/team structure and delegations of authority (approval thresholds).
- Service catalogue categories and SLAs.
- Who owns each regulatory obligation.
