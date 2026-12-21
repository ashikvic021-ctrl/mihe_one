# MIHE ONE — interface audit and redesign strategy

December 2026. Scope: every screen in the Stage 1 application (16 routes, 12 personas). Business logic, permissions, services, data model, workflows and server actions are unchanged unless noted in "Functional changes" below.

## 1. Audit of the Stage 1 interface

| # | Finding | Where | Effect |
|---|---|---|---|
| A1 | Every block sits in its own bordered, 12 px-radius card ("card soup"). | All pages | No hierarchy: a KPI, a form and a log all look equally important. |
| A2 | Navy-to-navy gradient "AI briefing" banner with icon tile and teal eyebrow. | Command Centre | The most decorative element on the page carries the least operational value. Reads as an AI template. |
| A3 | Eight identical KPI cards in a 4×2 grid, each with an "ⓘ" and a "Drill down ↗" link. | Command Centre | No primary metric; repeated link text; 50 % of the fold spent on equal boxes. |
| A4 | Uppercase teal eyebrow + H1 + paragraph description on every page, plus a "Synthetic demonstration data" pill. | All pages | Three lines of chrome before any work; domain name repeated from the sidebar. |
| A5 | Dark navy sidebar, 8 single-item groups (GROWTH, ACADEMIC, CONNECT, CORPORATE, CAMPUS…). | Shell | Heavy colour block; group labels cost more space than the items; no collapse per group. |
| A6 | Header holds only search, theme, bell, name and a bare sign-out icon. | Shell | No breadcrumbs, quick-create, task or approval access, or account menu. Sign-out is one mis-click away. |
| A7 | Status shown as filled colour pills everywhere (priority *and* status *and* standing in the same row). | Tables | Colour noise; nothing stands out because everything is coloured. |
| A8 | Tables have no sorting, column control, selection, export or density; 12 px row padding. | Students, tasks, cases, assets, audit | Not usable as operational tools at scale. |
| A9 | Student 360 shows everything on one long page. | Student record | Overwhelming; finance, support and timeline compete. |
| A10 | Admissions Kanban cards are full cards with badges; no table view; no per-stage next action. | Admissions | Hard to scan 80 records; no switch to a list. |
| A11 | Workflows shown as a text row of grey chips joined by "→". | Automate | Process shape (conditions, approvals) is invisible. |
| A12 | Forms: labels above inputs but no required markers, no inline validation styling, hint text inconsistent. | Tasks, cases, refunds, faults | Users discover errors only after submit. |
| A13 | Mobile: sidebar replaced by a horizontally scrolling strip of 14 pills. | Shell | Poor discoverability on phones; the student portal inherits the staff layout. |
| A14 | Dark mode is a blue-tinted inversion with teal primary buttons. | Theme | Low contrast in places; brand navy disappears. |
| A15 | Login: decorative concentric circles, six feature "chips", marketing headline. | Sign-in | Landing-page tropes. |
| A16 | Inconsistent one-offs: raw `<button>` styled inline on Students filter, raw select styles in Governance, ✕ glyph in toasts. | Various | Components reinvented per page. |
| A17 | Accessibility: icons without labels in places, placeholder-only inputs (concern, refund reason), colour-only overdue dates. | Various | WCAG 2.2 AA gaps. |

## 2. Strategy

**Principle:** typography and spacing carry hierarchy; borders separate, they do not box; colour means state.

1. **Tokens first** (`app/globals.css`): the supplied palette (navy #102740, teal #0D8B8B, canvas #F7F8FA, surface #FFFFFF, ink #17212E / #64748B / #94A3B8, border #E4E8ED, semantic #16835D / #B7791F / #C53D4B / #3267B2). 4 px spacing grid, radius 4/6/8, two elevations (overlay, popover), 150 ms motion, Geist + Geist Mono, tabular numerals. Dark theme designed separately on deep slate-navy.
2. **One component library** (`components/ui.tsx`, `components/data-table.tsx`, `components/overlays.tsx`): Button, Field/Input/Select/Textarea/Checkbox, Tabs, Status (dot + label), Breadcrumbs, Pagination, Tooltip, Menu, Dialog, Drawer, Toast, Empty/Loading/Error states, Metric, Section, RecordHeader, Timeline, Chart primitives, DataTable.
3. **Shell**: light sidebar (248 / 64 px) with institutional groups that collapse, compact 52 px header (breadcrumbs, search ⌘K, quick-create, tasks, approvals, notifications, Intelligence panel, account menu), mobile drawer navigation.
4. **Command Centre** as a deliberate hierarchy: compact header → four headline metrics on a ruled strip → trend + funnel → action centre and deadlines → activity.
5. **Records**: one RecordHeader pattern (identity, status, metadata, actions) + URL tabs + right context panel; used by Student 360, cases and workflows.
6. **Tables**: one DataTable with sort, filter, column visibility (remembered per table), selection, CSV export of the rows you can already see, pagination and density.
7. **CRM**: Kanban/table switch, slimmer cards with stage age and next action.
8. **Automation Studio**: workflow canvas showing trigger, steps, conditions and human-approval nodes; execution history and retry beside it.
9. **Intelligence** moves into a collapsible right panel available everywhere, seeded with page-relevant questions; the briefing becomes plain text, not a banner.
10. **QA**: type check, lint, unit/integration, build, e2e, plus screenshots at 1440, 1024, 768 and 390 px in both themes.

## 3. Functional changes (documented, low-risk)

- **Campus switcher**: not added to the header. Services are not campus-scoped yet, so a switcher would be a fake control. The student list gains a campus column filter instead. Proper campus scoping needs service changes — proposed for R1.
- **Bulk actions**: limited to CSV export of selected rows already visible to the user. Bulk complete/assign needs new audited service functions — proposed, not built.
- **Saved views**: existing URL views (Mine / Team / Overdue …) plus per-user remembered column layout and sort (browser storage). Server-stored shared views need a table — proposed.
- **Application detail, agent profiles, version history, draft/publish and simulation in Automate**: need data the Stage 1 schema does not hold. Not faked; listed on the roadmap.
- E2E tests were updated where the Student 360 moved content into tabs.
