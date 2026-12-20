# Security model

## Implemented in Stage 1

| Control | How |
|---|---|
| Server-side authorisation | `requirePermission` on every page, `assertPermission` in every server action, permission-scoped SQL in services and search |
| Record & field rules | Students see only their own data; confidential interventions redacted in SQL; sensitive case categories filtered; fees need `students.finance`; internal case notes hidden from students |
| Sessions | HMAC-SHA256 signed, HttpOnly, SameSite=Lax, Secure in production, 8-hour expiry; constant-time signature check; `SESSION_SECRET` (32+ chars) required in production |
| Demo sign-in | Disabled in production unless `DEMO_SIGN_IN=true` is set deliberately (for a demo environment only) |
| Maker-checker | Code check + database CHECK constraint: the requester can never decide their own approval |
| Audit | Append-only `audit_log` (trigger blocks UPDATE/DELETE); sign-ins, decisions, record views, case changes, automation failures, AI questions |
| Input validation | Zod on every action; parameterised SQL everywhere (no string-built user input) |
| Idempotency | Unique event keys and unique (workflow, event) executions prevent duplicate effects |
| Headers | nosniff, frame DENY, referrer policy, permissions policy, COOP, noindex |
| AI safety | No model connected; Intelligence answers only from permission-checked queries; questions are audited |
| Data | Synthetic only; `.invalid` email domains; no real student data in the repo |

## Required before production (not yet built)

1. **Institutional SSO + MFA** (Entra ID / OIDC) and removal of demo sign-in from that environment.
2. **CSRF/origin checks** beyond Next.js server-action defaults for any REST endpoints; nonce-based CSP.
3. **Rate limiting** on sign-in, search and AI endpoints.
4. **Secrets management** (Key Vault / Secrets Manager), encrypted backups with tested restore, encryption at rest via managed Postgres.
5. **Scoped roles (ABAC)**: campus/department scopes, delegations, time-bound access, periodic access reviews.
6. **Document vault** with malware scanning and signed URLs.
7. **Observability**: OpenTelemetry traces, structured logs, alerting on failed automations.
8. **Dependency and container scanning** in CI; penetration test; Essential Eight alignment review.
9. **Privacy**: privacy impact assessment, retention schedules, automated-decision disclosures.

See OWASP ASVS and the ASD Essential Eight for the checklists to run at Release 1 sign-off.
