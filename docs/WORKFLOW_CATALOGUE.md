# Workflow catalogue

_Generated from `db/workflows.ts` by `npm run docs`._

Every workflow is data: a trigger event, an automation authority level (L1–L4), an owner and ordered steps. Step types: Create task, Request approval, Send notification, Call integration, Update asset status. Any step may carry a `when` condition.

## Service request triage (`connect.case_triage`)

Acknowledges a new MIHE Connect case, routes it to the owning team with an SLA task and alerts the operations manager when it is urgent.

- **Trigger:** `case.created`
- **Authority level:** L3
- **Owner:** student-services
- **Steps:**
  1. Send notification — “We received your request {{payload.case_number}}”
  2. Create task — “Respond to {{payload.case_number}}: {{payload.subject}}”
  3. Send notification — “Urgent case {{payload.case_number}}” _(only if payload.priority = urgent)_

## Refund request (maker-checker) (`finance.refund_approval`)

Routes a refund request to a finance approver who is not the requester. Only after approval is a processing task created for the accounting system, which stays the ledger of record.

- **Trigger:** `refund.requested`
- **Authority level:** L4
- **Owner:** finance
- **Steps:**
  1. Request approval — “Refund {{payload.amount_display}} to {{payload.student_name}}”
  2. Create task — “Process approved refund for {{payload.student_name}} in the accounting system”
  3. Send notification — “Your refund has been approved”

## Academic progress alert (`success.academic_alert`)

Turns a lecturer's concern into a supportive follow-up task for the student's adviser. It never changes enrolment, CoE or grades.

- **Trigger:** `academic.alert.created`
- **Authority level:** L3
- **Owner:** student-success
- **Steps:**
  1. Create task — “Supportive outreach: {{payload.student_name}}”
  2. Send notification — “New academic alert for {{payload.student_name}}”

## Enrolment → onboarding (`admissions.enrolment_onboarding`)

When an enrolment is confirmed: syncs the learning platform (mocked Moodle), assigns onboarding tasks to Registry and IT and welcomes the student.

- **Trigger:** `enrolment.confirmed`
- **Authority level:** L3
- **Owner:** admissions
- **Steps:**
  1. Call integration — moodle: Enrol {{payload.applicant_name}} in {{payload.programme_code}} units
  2. Create task — “Issue student ID card: {{payload.applicant_name}}”
  3. Create task — “Provision accounts and MFA: {{payload.applicant_name}}”
  4. Send notification — “New student to welcome: {{payload.applicant_name}}”
  5. Send notification — “Welcome to MIHE”

## QR asset fault → work order (`campus.asset_fault`)

A fault reported by QR code marks the asset as faulty and creates a work order for IT & Facilities with an SLA.

- **Trigger:** `asset.fault.reported`
- **Authority level:** L3
- **Owner:** campus
- **Steps:**
  1. Update asset status
  2. Create task — “Work order: {{payload.asset_name}} in {{payload.room_name}}”

## Compliance deadline reminder (`governance.deadline_reminder`)

Scheduled daily: for each obligation due within 30 days, creates a task for its owner (once per obligation per day).

- **Trigger:** `compliance.deadline.approaching`
- **Authority level:** L3
- **Owner:** governance
- **Steps:**
  1. Create task — “Compliance deadline in {{payload.days_left}} days: {{payload.title}}”

## Unit withdrawal follow-up (`registry.unit_withdrawal`)

When a student withdraws from a unit in My MIHE: Registry checks the record and fee adjustment, and the student gets a confirmation. It never changes fees or grades by itself.

- **Trigger:** `enrolment.unit_withdrawn`
- **Authority level:** L3
- **Owner:** academic
- **Steps:**
  1. Create task — “Confirm unit withdrawal: {{payload.student_name}} from {{payload.unit_code}}”
  2. Send notification — “You have withdrawn from {{payload.unit_code}}”

