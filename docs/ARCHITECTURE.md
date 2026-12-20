# Architecture

## Shape: a modular monolith with an event-driven automation core

```
 Experience layer      Staff workspaces · My MIHE (student) · (Agent portal — existing app, to be connected)
        │              Next.js App Router, React Server Components, server actions
 Identity & access     Signed session → user → role → permissions (lib/auth). SSO/MFA via Entra ID in production
        │
 Domain services       lib/services/*  (command, work, connect, records, automate, search, intelligence)
        │                 every read/write checks permissions server-side and writes audit entries
 MIHE Automate         lib/workflow/engine.ts — events (idempotent) → workflow executions → steps
        │                 create_task · request_approval · notify · integration · set_asset_status
 Data                  PostgreSQL (db/migrations). PGlite in development, managed Postgres in production
        │
 Integrations          Adapters registered in `integrations` (all mock in Stage 1): Moodle, SIS, accounting, email, PRISMS (manual)
```

### Request flow

1. A page (server component) calls `requireUser()` / `requirePermission()` and then a service.
2. A form posts to a server action in `app/actions.ts`, which validates with Zod, calls `assertPermission()` and a service.
3. Services run writes in one transaction (`tx`) that also writes the audit entry and, where relevant, publishes an event.
4. `publishEvent` inserts the event (unique idempotency key), creates one execution per subscribed workflow (unique per workflow + event) and runs steps.
5. An approval step parks the execution (`waiting_approval`); `decideApproval` resumes it. An integration failure parks it as `failed` with the error; an administrator retries it from the failed step.

### Why these choices

| Decision | Reason |
|---|---|
| Next.js 16 + React 19 + TypeScript (strict) | Matches the existing MIHE Agent Portal; one stack for the team. |
| Server actions + services instead of a separate NestJS API in Stage 1 | Fewer moving parts while the domain model settles. Services are framework-free and can be exposed through a REST/OpenAPI layer (planned) without rewrites. |
| PostgreSQL, plain SQL migrations | Portable to Azure/AWS managed Postgres. PGlite (real Postgres in WASM) gives a zero-setup dev and test database, so tests exercise real constraints and triggers. |
| Workflow definitions as data (JSON steps validated by Zod) | Versionable, auditable, and ready for a visual builder. A durable runner (Temporal or a queue worker) can replace `runExecution` later without changing definitions. |
| In-process execution in Stage 1 | Synchronous and transactional: an event and all of its effects commit or roll back together. Long-running/timer steps arrive with the durable runner. |
| Append-only audit table enforced by trigger | Tamper resistance at the database level, not just in code. |
| Maker-checker enforced in code **and** by a CHECK constraint | Defence in depth for financial approvals. |

## Architecture decision log

| # | Date | Decision |
|---|---|---|
| ADR-001 | 2026-12-20 | Build MIHE ONE as a new repository (`mihe_one`); keep the live Agent Portal unchanged and connect it later as module 05. |
| ADR-002 | 2026-12-20 | Stage 1 uses Next.js server actions over framework-free services; REST/OpenAPI layer deferred to Release 2. |
| ADR-003 | 2026-12-20 | PGlite for development and automated tests; managed PostgreSQL for staging and production. |
| ADR-004 | 2026-12-20 | Workflow engine runs in-process with idempotent events and resumable executions; durable runner deferred. |
| ADR-005 | 2026-12-20 | Demo persona sign-in for development only; production requires institutional SSO (Entra ID / OIDC) + MFA. |
| ADR-006 | 2026-12-20 | MIHE Intelligence Stage 1 is rules-based (L1) over permission-checked queries; no LLM until the AI gateway and governance are approved. |

## Code map

```
app/                 routes: (app)/ staff + student workspaces, login, denied; actions.ts (all mutations)
components/          shell (sidebar, top bar, command palette, toaster), UI primitives, Student 360, case views
lib/auth/            permissions.ts (roles → permissions), session.ts (signed cookie, guards)
lib/services/        domain services (server-only)
lib/workflow/        engine.ts (events, executions, steps)
lib/modules.ts       30-module catalogue with honest status
db/migrations/       PostgreSQL schema
db/seed.ts           synthetic data generator (deterministic), db/workflows.ts (workflow catalogue)
tests/               unit, integration (PGlite), e2e (Playwright)
docs/                this documentation set
```
