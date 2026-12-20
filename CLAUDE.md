# MIHE ONE — working rules for coding agents

Read `README.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION_STATUS.md` and `docs/ROADMAP.md` before changing anything.

- Next.js 16 (App Router) + React 19 + strict TypeScript. Check `node_modules/next/dist/docs/` before using Next APIs: this version differs from older ones (async `params`/`searchParams`/`cookies`).
- Every page calls `requireUser`/`requirePermission`; every server action calls `assertPermission` (or `staff(...)`). Never rely on hiding UI.
- Writes go through services in `lib/services/*` inside `tx()`, write an `audit()` entry, and publish an event when other modules should react.
- New automated behaviour = a workflow definition in `db/workflows.ts` plus tests, not ad-hoc code in an action.
- Use synthetic data only. Never connect live MIHE systems, send real email/SMS, process payments or deploy publicly without explicit approval.
- Keep `lib/modules.ts` status honest; update `docs/IMPLEMENTATION_STATUS.md` and run `npm run docs` after changing permissions, modules or workflows.
- Before declaring work done: `npx tsc --noEmit`, `npx eslint`, `npm test`, `npm run build`, `npm run test:e2e`.
