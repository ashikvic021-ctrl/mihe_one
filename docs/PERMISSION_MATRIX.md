# Permission matrix

_Generated from `lib/auth/permissions.ts` by `npm run docs`. Every permission is checked on the server (page loaders, server actions, search). Hiding navigation is never the control._

| Permission | Meaning | Executive leadership | Campus & operations manager | Admissions & marketing | Student success adviser | Finance & accounts | Compliance & quality | Lecturer | IT & facilities | System administrator | Student |
|---|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| `command.view` | See the Executive Command Centre | ● | ● |  |  |  |  |  |  |  |  |
| `tasks.view_all` | See every team's tasks (not just your own and your team's) | ● | ● |  |  |  |  |  |  |  |  |
| `approvals.general` | Decide general operational approvals | ● | ● |  |  |  |  |  |  |  |  |
| `approvals.finance` | Decide financial approvals (refunds, commissions, expenditure) |  |  |  |  | ● |  |  |  |  |  |
| `approvals.academic` | Decide academic approvals |  |  |  |  |  |  |  |  |  |  |
| `audit.view` | Read the institutional audit trail | ● |  |  |  |  | ● |  |  | ● |  |
| `automate.view` | See workflows, executions and integrations | ● | ● |  |  |  | ● |  | ● | ● |  |
| `automate.manage` | Enable, pause, retry and simulate workflows |  |  |  |  |  |  |  |  | ● |  |
| `connect.view` | See service desk cases | ● | ● | ● | ● | ● | ● |  | ● |  |  |
| `connect.manage` | Work on, assign and resolve service desk cases |  | ● |  | ● |  | ● |  | ● |  |  |
| `connect.sensitive` | See cases in sensitive (wellbeing, complaints) categories |  |  |  | ● |  | ● |  |  |  |  |
| `students.view` | See Student 360 records | ● | ● | ● | ● | ● | ● | ● |  |  |  |
| `students.confidential` | See confidential support and wellbeing interventions |  |  |  | ● |  |  |  |  |  |  |
| `students.finance` | See student fee accounts | ● |  |  |  | ● |  |  |  |  |  |
| `finance.request_refund` | Raise refund requests |  |  |  |  | ● |  |  |  |  |  |
| `academic.raise_alert` | Raise academic progress alerts |  |  |  | ● |  |  | ● |  |  |  |
| `campus.view` | See campus assets and work orders | ● | ● |  |  |  |  |  | ● | ● |  |
| `campus.report_fault` | Report an asset fault |  | ● | ● | ● | ● | ● | ● | ● | ● | ● |
| `governance.view` | See the compliance and risk registers | ● | ● |  |  |  | ● |  |  | ● |  |
| `governance.manage` | Update obligations and risks |  |  |  |  |  | ● |  |  |  |  |
| `admissions.view` | See the admissions pipeline | ● |  | ● |  |  | ● |  |  |  |  |
| `admissions.manage` | Confirm enrolments |  |  | ● |  |  |  |  |  |  |  |
| `self.portal` | Use the student self-service portal (own records only) |  |  |  |  |  |  |  |  |  | ● |

## Record- and field-level rules

- **Students** see only their own record, cases and fees (`self.portal`); every staff source is closed to them.
- **Confidential wellbeing interventions** are returned with their text redacted unless the viewer holds `students.confidential` (Student Success only).
- **Sensitive service categories** (wellbeing, complaints) are filtered out of lists, search and Student 360 unless the viewer holds `connect.sensitive`.
- **Fee accounts** require `students.finance`.
- **Approvals** can only be decided by a holder of the approval's permission who is not the requester (maker-checker, also enforced by a database constraint).
- **Student internal notes** on cases are never returned to the student.
- **Viewing a Student 360 record** writes a `student.viewed` audit entry.
