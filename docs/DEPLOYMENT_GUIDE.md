# Deployment guide

## Local (no external services)

```bash
npm install
npm run dev            # http://localhost:3000 — creates .data/pglite and loads synthetic data on first start
npm run db:reset       # wipe and re-seed the local database
```

Sign in with any demonstration persona. Each role sees a different workspace.

## Environment variables

| Name | Required | Purpose |
|---|---|---|
| `SESSION_SECRET` | production | 32+ random characters to sign sessions (`openssl rand -base64 32`) |
| `DATA_DIR` | no | PGlite directory (default `.data/pglite`) |
| `MIHE_WEBSITE_URL` | no | The public MIHE website (default `https://mihe-next.vercel.app`). Sign-in links back to its Staff access section. |
| `DEMO_ACCESS_CODE` | hosted demo | When set, every page asks for this code (browser password prompt, any user name) before MIHE ONE's own sign-in. Keeps a hosted demo private. |
| `DEMO_SIGN_IN` | no | `true` enables persona sign-in in a production build. **Only for an isolated demo environment.** |

## Demo environment (synthetic data)

`npm run build && DEMO_SIGN_IN=true SESSION_SECRET=… npm start` on any Node 22 host with a persistent disk for `DATA_DIR`. Keep it private (not indexed, access-restricted): it is a demonstration, not a production system. Pages already send `X-Robots-Tag: noindex`; set `DEMO_ACCESS_CODE` to put a password in front of everything.

### Hosted private demo on Render

The repo has a `Dockerfile` and a Render Blueprint (`render.yaml`). PGlite keeps its data on a 1 GB disk mounted at `/data`, so it needs one always-on server with a disk, not serverless (Vercel would lose every change).

1. The Blueprint deploys branch `claude/project-thread-egqr8x` (the repo's default).
2. In Render: **New > Blueprint**, connect GitHub, pick `ashikvic021-ctrl/mihe_one`. Render reads `render.yaml`.
3. When asked, type a `DEMO_ACCESS_CODE`. Render generates `SESSION_SECRET` itself.
4. Apply. The Blueprint uses Render's **free** plan (chosen Dec 2026): no cost, but the service sleeps after 15 idle minutes, the first visit after that takes about a minute, and every restart re-seeds the synthetic data, so demo changes are lost. For lasting data switch to `starter` with the disk shown in `render.yaml` (about US$7.25 a month).
5. Open the `https://mihe-one-demo….onrender.com` address, enter the access code, and check `/login`.
6. In Vercel, project `mihe-next`: **Settings > Environment Variables**, add `VITE_MIHE_ONE_URL` = that address, then redeploy. The website's Staff access section then shows **Sign in to MIHE ONE**.

Any Docker host with a persistent volume works the same way (Railway, Fly.io in Sydney, Azure Container Apps): build the `Dockerfile`, mount a volume at `/data`, set the variables above, health check `/healthz`.

## Production (not yet approved)

Production needs the items in [SECURITY_MODEL.md](SECURITY_MODEL.md) first. Target shape:

- Azure (preferred if MIHE uses Microsoft 365 / Entra ID) or AWS, Australian region.
- Managed PostgreSQL (replace PGlite with a `pg` pool behind `lib/db.ts`; migrations apply unchanged).
- Container (Docker) on App Service / Container Apps, CI/CD from GitHub with branch protection.
- Entra ID SSO + MFA; Key Vault for secrets; OpenTelemetry; encrypted backups with tested restore.
- Separate dev, test, staging and production environments. Real data only after MIHE approves hosting, privacy and access arrangements.

## Link from the MIHE website

The website (repo `mihe-next`) has a Staff access section at `/contact#staff-access`. Set `VITE_MIHE_ONE_URL` in the website's Vercel project to this deployment's address and redeploy the website: the section then shows a "Sign in to MIHE ONE" button that opens `/login?from=website` here. Sign-in links back to the website through `MIHE_WEBSITE_URL`.
