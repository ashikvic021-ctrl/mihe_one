# Test strategy

| Layer | Tool | Location | What it proves |
|---|---|---|---|
| Unit | Vitest | `tests/unit` | Permission matrix rules (student isolation, confidential access), navigation filtering, module catalogue integrity, session signing/tamper/expiry |
| Integration | Vitest + PGlite (real Postgres) | `tests/integration` | Seed, workflow engine (idempotency, failure + resume, paused → skipped, approval wait/resume, conditional steps), maker-checker constraint, append-only audit |
| End-to-end | Playwright | `tests/e2e` | Student request → staff resolution → student notification; refund maker-checker across two finance users; automation retry; enrolment → onboarding; server-side denial for a lecturer; permission-scoped command palette |

Run:

```bash
npm test                          # unit + integration (no services needed)
npm run build && npm run test:e2e # starts the built app on a fresh synthetic database
```

If Playwright's browser is not installed, either run `npx playwright install chromium` or set `PW_CHROMIUM_PATH` to an existing Chromium.

## Stage 1 results (20 Dec 2026)

- Unit + integration: **17/17 passed**
- End-to-end: **6/6 passed**
- `tsc --noEmit`, `eslint`, `next build`: clean

## Still to add

API contract tests (with the REST layer), accessibility scans (axe) in e2e, cross-record access fuzzing per role, load tests on Command Centre queries, backup/restore drills, visual regression for the design system.
