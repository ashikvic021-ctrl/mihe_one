# Integration register

All integrations are **mocked** in Stage 1 and labelled so in the UI. No live MIHE system is connected, no email/SMS is sent, no payment is processed. Connecting any live system needs explicit approval from MIHE.

| System | Authoritative for | Stage 1 | Planned approach |
|---|---|---|---|
| Moodle LMS | Learning activity, submissions | Mock adapter with health toggle; used by onboarding | Moodle web services (token per service account), LTI where suitable |
| Student information system | Official enrolments, results | Mock | Edu-API / vendor API; MIHE ONE never creates competing official records |
| Accounting system | General ledger, payments | Mock; refunds create a processing task only | Read invoices/payments; post approved journals via API |
| Email / SMS provider | Delivery | Simulated notifications only | Approved provider with signed webhooks, templates, opt-outs |
| Identity provider | Authentication | Demo sign-in | Microsoft Entra ID (OIDC), MFA, group → role mapping |
| PRISMS | CoE functions | Manual process placeholder | Authorised manual or supported mechanisms only; no assumption of an open API |
| MIHE website (mihe-next) | Public information, staff entry point | Linked: website Staff access button opens `/login?from=website`; sign-in links back (`MIHE_WEBSITE_URL`). No data shared | Website sign-in hands off to Entra ID SSO once R1 lands |
| MIHE Agent Portal (existing app) | Agent applications, referee checks, agreements | Not connected | Events/API between the two apps; agency 360 inside MIHE ONE |
| Payment gateway | Card payments | None | Signed webhooks, idempotency keys, reconciliation reports |
| E-signature | Offers, agreements | None | Provider API with signed webhooks |

Integration controls to implement with each live adapter: authentication, validation, rate limiting, webhook signature checks, event de-duplication, retries with backoff, health monitoring, reconciliation reports, secrets in a vault.
