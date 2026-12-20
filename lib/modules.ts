/**
 * The 30 MIHE ONE modules across nine domains, with honest implementation status.
 *  - "live": a working Stage 1 slice exists in this app (persisted, permission-checked, audited).
 *  - "foundation": the shared engine supports it and a first slice exists, but the module is far from complete.
 *  - "planned": not built yet. Scheduled in docs/ROADMAP.md.
 */
export type ModuleStatus = "live" | "foundation" | "planned";
export type Domain = { key: string; name: string; tagline: string };

export const DOMAINS: Domain[] = [
  { key: "command", name: "MIHE Command", tagline: "Executive management" },
  { key: "growth", name: "MIHE Growth", tagline: "Marketing, agents and admissions" },
  { key: "academic", name: "MIHE Academic", tagline: "Academic and student administration" },
  { key: "connect", name: "MIHE Connect", tagline: "Student services" },
  { key: "corporate", name: "MIHE Corporate", tagline: "Finance, HR and procurement" },
  { key: "campus", name: "MIHE Campus", tagline: "Campus operations" },
  { key: "governance", name: "MIHE Governance", tagline: "Compliance, quality and risk" },
  { key: "automate", name: "MIHE Automate", tagline: "Workflow automation" },
  { key: "intelligence", name: "MIHE Intelligence", tagline: "AI and analytics" },
];

export const MODULES: { no: number; name: string; domain: string; status: ModuleStatus; href?: string; scope: string; release: number }[] = [
  { no: 1, name: "Executive Command Centre", domain: "command", status: "live", href: "/", scope: "Governed KPIs with definitions and sources, exception centre, team performance, briefing.", release: 1 },
  { no: 2, name: "Business Intelligence & Reporting", domain: "intelligence", status: "planned", scope: "Custom reports, cohort analytics, scheduled reports.", release: 5 },
  { no: 3, name: "Strategy, Projects & Performance", domain: "command", status: "planned", scope: "Strategic plans, projects, milestones, action registers.", release: 4 },
  { no: 4, name: "Marketing CRM", domain: "growth", status: "planned", scope: "Leads, enquiries, campaigns, attribution.", release: 2 },
  { no: 5, name: "Education Agent & Partnership CRM", domain: "growth", status: "foundation", scope: "Agency register and review dates here; applications, referee checks and agreements run in the existing MIHE Agent Portal, to be connected.", release: 2 },
  { no: 6, name: "Admissions & Applications", domain: "growth", status: "foundation", href: "/admissions", scope: "Pipeline view and enrolment confirmation that triggers onboarding. Assessment, offers and documents are Release 2.", release: 2 },
  { no: 7, name: "Communications Centre", domain: "growth", status: "foundation", scope: "Notification engine (in-app; email/SMS simulated only). Templates and campaigns are Release 2.", release: 2 },
  { no: 8, name: "Student Information Management", domain: "academic", status: "live", href: "/students", scope: "Student 360 with field-level permissions; the approved SIS stays authoritative.", release: 3 },
  { no: 9, name: "Orientation & Onboarding", domain: "academic", status: "foundation", href: "/automate", scope: "Enrolment → onboarding workflow (tasks, mocked Moodle sync, welcome).", release: 3 },
  { no: 10, name: "Curriculum & Course Management", domain: "academic", status: "foundation", scope: "Units, prerequisites and per-student study plans (synthetic BIT course) behind My MIHE self-enrolment. Staff course management, versions and accreditation are Release 3.", release: 3 },
  { no: 11, name: "Timetable & Scheduling", domain: "academic", status: "foundation", scope: "Class activities, student class registration with clash and seat checks in My MIHE. Staff scheduling, rooms optimisation and exams are Release 3.", release: 3 },
  { no: 12, name: "LMS (Moodle) Integration", domain: "academic", status: "foundation", href: "/automate", scope: "Mock adapter with health and failure handling; real Moodle web services later.", release: 3 },
  { no: 13, name: "Assessment & Examinations", domain: "academic", status: "foundation", scope: "Assessment items, weights, marks and GPA shown to students. Moderation, results approval and integrity cases are Release 3.", release: 3 },
  { no: 14, name: "Academic Progress & Retention", domain: "academic", status: "live", href: "/students?standing=at_risk", scope: "Lecturer alerts → adviser outreach tasks. Never automatic penalties.", release: 3 },
  { no: 15, name: "Graduation & Alumni", domain: "academic", status: "planned", scope: "Eligibility, documents, verification, alumni.", release: 5 },
  { no: 16, name: "MIHE Connect Service Management", domain: "connect", status: "live", href: "/connect", scope: "Service catalogue, cases, routing, SLAs, notes, student-visible progress.", release: 1 },
  { no: 17, name: "Wellbeing & Accessibility", domain: "connect", status: "foundation", href: "/connect", scope: "Sensitive case categories and confidential interventions with separate permissions.", release: 3 },
  { no: 18, name: "Library & Academic Skills", domain: "connect", status: "planned", scope: "Workshops, appointments, resources.", release: 3 },
  { no: 19, name: "Careers & Community", domain: "connect", status: "foundation", scope: "Campus events with RSVP, capacity and waitlists, student communities (join, post, react) and study space booking in My MIHE. Internships, mentoring and staff club management are Release 5.", release: 5 },
  { no: 20, name: "Complaints, Appeals & Feedback", domain: "connect", status: "foundation", href: "/connect", scope: "Restricted complaint category routed to Governance. Full procedure Release 3.", release: 3 },
  { no: 21, name: "Student Finance", domain: "corporate", status: "foundation", href: "/finance", scope: "Fee accounts, overdue view, refund requests with maker-checker approval.", release: 4 },
  { no: 22, name: "Corporate Finance & Procurement", domain: "corporate", status: "foundation", href: "/approvals", scope: "Procurement approvals through the shared approval inbox.", release: 4 },
  { no: 23, name: "Human Resources & Workforce", domain: "corporate", status: "planned", scope: "Staff records, leave, qualifications, payroll integration.", release: 4 },
  { no: 24, name: "Campus, Assets & Facilities", domain: "campus", status: "live", href: "/campus", scope: "Asset register, QR fault reporting → work orders, repair verification.", release: 4 },
  { no: 25, name: "Safety, Security & Incidents", domain: "campus", status: "planned", scope: "Incidents, visitors, hazards, emergencies.", release: 4 },
  { no: 26, name: "IT Service Management", domain: "campus", status: "foundation", href: "/connect", scope: "IT & account access category in MIHE Connect; device inventory later.", release: 4 },
  { no: 27, name: "Compliance & Quality Assurance", domain: "governance", status: "live", href: "/governance", scope: "Obligation register, evidence counts, automated deadline reminders.", release: 1 },
  { no: 28, name: "Policy & Records Management", domain: "governance", status: "planned", scope: "Controlled documents, versions, retention.", release: 4 },
  { no: 29, name: "Risk, Audit & Governance", domain: "governance", status: "live", href: "/governance", scope: "Risk register with heat scoring; immutable audit trail; automated decision register.", release: 1 },
  { no: 30, name: "MIHE Automate & AI Studio", domain: "automate", status: "live", href: "/automate", scope: "Event-driven workflow engine, approvals, retries, idempotency, pause switches, integration health. Visual builder and AI copilots later.", release: 1 },
];
