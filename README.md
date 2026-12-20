# MIHE ONE

**The intelligent institutional operating system of Melbourne Institute of Higher Education.**
Enterprise architecture · Intelligent CRM · Campus ERP · Digital student experience · Autonomous workflows.

> One identity. One operational interface. Connected authoritative records. One automation engine. One institutional intelligence layer.

This repository holds **Stage 0 (architecture) and Stage 1 (institutional foundation)** of MIHE ONE. It is a working application you can run locally in a minute, with **synthetic data only** — no live MIHE system is connected.

![Command Centre](docs/screenshots/command-centre.png)

## Run it

```bash
npm install
npm run dev        # → http://localhost:3000
```

No database or services to set up: the app runs real PostgreSQL in-process (PGlite) and loads deterministic synthetic data on first start. Pick a persona on the sign-in screen — the CEO, an adviser, a finance officer, a lecturer, the systems administrator or the student Alex Smith — and each sees a different, permission-checked workspace.

## What works today

| Area | Highlights |
|---|---|
| **Command Centre** | Governed KPIs (each with definition, source and drill-down), enrolment trend, recruitment funnel, student success, exceptions with owners, compliance deadlines, team workload, activity |
| **MIHE Automate** | Event-driven workflow engine: idempotent events, approvals that pause runs, failures that wait visibly for retry, pause switches, integration health, run logs |
| **Approvals & tasks** | One inbox and one task list for every department; maker-checker enforced in code and in the database |
| **MIHE Connect** | Student service desk: catalogue with SLAs, routing, notes, statuses, student-visible progress, confidential categories |
| **Student 360 / My MIHE** | Longitudinal record from enquiry to today, fees, cases, interventions with confidential redaction; student self-service |
| **Governance** | Obligation register with deadline reminders, risk register, automated decision register, append-only audit trail |
| **Campus** | QR-style fault reporting → work orders → repair verification |
| **MIHE Intelligence** | Grounded, permission-aware answers to operational questions, each with its source (no LLM connected yet) |
| **Module catalogue** | All 30 modules across 9 domains with honest status: 8 live, 11 foundation, 11 planned |

## Quality

```bash
npx tsc --noEmit && npx eslint     # types + lint
npm test                           # 17 unit + integration tests (real Postgres via PGlite)
npm run build && npm run test:e2e  # 6 browser flows on a fresh database
```

## Documentation

[Product vision](docs/PRODUCT_VISION.md) · [Architecture & decisions](docs/ARCHITECTURE.md) · [Module catalogue](docs/MODULE_CATALOGUE.md) · [Information architecture](docs/INFORMATION_ARCHITECTURE.md) · [Data model](docs/DATA_MODEL.md) · [Permission matrix](docs/PERMISSION_MATRIX.md) · [Design system](docs/DESIGN_SYSTEM.md) · [Redesign strategy](docs/REDESIGN_STRATEGY.md) · [API & events](docs/API_SPECIFICATION.md) · [Workflow catalogue](docs/WORKFLOW_CATALOGUE.md) · [Integration register](docs/INTEGRATION_REGISTER.md) · [Security model](docs/SECURITY_MODEL.md) · [Regulatory requirements](docs/REGULATORY_REQUIREMENTS.md) · [Test strategy](docs/TEST_STRATEGY.md) · [Deployment](docs/DEPLOYMENT_GUIDE.md) · [Roadmap](docs/ROADMAP.md) · [Implementation status](docs/IMPLEMENTATION_STATUS.md)

## Ground rules

Synthetic data only until MIHE approves hosting, privacy and access arrangements. No live integrations, real emails or SMS, payments or public deployment without explicit approval. AI never makes final academic, financial, welfare or regulatory decisions. This is a blueprint-driven foundation, not a production system — see the [security model](docs/SECURITY_MODEL.md) for what production still needs.
