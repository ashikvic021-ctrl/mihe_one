# Regulatory requirements (working register)

MIHE ONE helps MIHE manage regulatory work. It does **not** guarantee compliance, and every requirement below must be verified by MIHE's compliance team against current authoritative sources before it is relied on.

| Framework | Relevance to MIHE ONE | Where it shows up |
|---|---|---|
| TEQSA — Higher Education Standards Framework (Threshold Standards) 2021 | Governance, student support, complaints, academic integrity | Obligation register, complaints category, risk register |
| ESOS Act 2000 and National Code 2018 | Overseas students: agents (Std 4), support (Std 6), course progress, complaints | Agency register and reviews, academic alerts, wellbeing cases |
| CRICOS registration conditions for MIHE | Recruitment, agent monitoring, enrolment capacity, independent review | Capacity KPI, OB-01..OB-03 obligations |
| PRISMS | Confirmation of Enrolment functions | Marked as a manual/authorised process; no assumed API |
| Privacy Act 1988 (incl. 2024 amendments) | Personal information; automated-decision transparency from **10 Dec 2026** | Automated decision register, audit trail, field-level rules |
| Accessibility (DDA, Disability Standards for Education) | Accessible services and interface | WCAG 2.2 AA design target |
| National Student Ombudsman | Complaint pathways | Complaints category routed to Governance |

## Dates carried from the source plan (verify)

- **31 March 2027** — evidence of governing-body consideration of the independent review and responsive actions (published CRICOS conditions). Recorded as obligation OB-01. MIHE must confirm against its latest TEQSA correspondence and act on it independently of this software.
- **10 December 2026** — Privacy Act transparency requirements for certain automated decisions take effect. Recorded as obligation OB-06.

## Design rules that follow

- Regulations are configurable data (obligations, rules), not hard-coded logic.
- No automation cancels enrolments or CoEs, imposes academic penalties or determines complaints.
- Risk indicators are signals for support, reviewed by a person.
- Regulatory submissions are always made by an authorised officer.
