# Design system

MIHE ONE is a serious institutional operating system, not a landing page. Typography and spacing carry hierarchy; hairlines separate rather than box; colour means state. Light is the default; dark is a separately tuned theme. Strategy and audit: [REDESIGN_STRATEGY.md](REDESIGN_STRATEGY.md).

Code: tokens in `app/globals.css`; primitives in `components/ui.tsx`; interactive pieces in `components/data-table.tsx`, `components/overlays.tsx`, `components/action-form.tsx`, `components/charts.tsx`; shell in `components/shell.tsx`.

## Tokens

### Colour

Look: **Royal blue** (chosen by riad, 20 Dec 2026): navy sidebar, bright blue actions and charts, Figtree type, text one step larger than before. Design pass with Base44 (20 Dec): rounded-2xl cards with `shadow-quiet`, uppercase `eyebrow` labels, light display numbers and titles (`display`), engraved grid texture and soft blue glow on navy surfaces (`engrave`, `drift`), sidebar user card. The token names `teal*` are kept in code for stability; they now hold the blue accent.

| Token | Light | Dark | Use |
|---|---|---|---|
| `navy` | `#0E2140` | `#0E2140` | Sidebar, avatar, secondary chart series |
| `primary` / `on-primary` | `#1F5FD6` / `#FFFFFF` | `#5B97F8` / `#06142C` | Primary buttons, active sidebar item |
| `teal` / `teal-strong` (blue accent) | `#1F5FD6` / `#174FB5` | `#6EA0F5` / `#8FB6F8` | Focus, interactive marks. **Text links use `teal-strong`** |
| `bg` (canvas) | `#F4F7FC` | `#0C1622` | Page background |
| `surface` / `surface-2` / `surface-3` | `#FFFFFF` / `#F2F4F7` / `#EAEDF1` | `#111D2B` / `#172535` / `#1D2D40` | Panels, hover rows, selected nav, tracks |
| `line` / `line-strong` | `#E2E8F2` / `#CFD6DE` | `#22344A` / `#30465F` | Hairlines; input borders |
| `ink` / `ink-2` | `#17212E` / `#3C4859` | `#E6ECF3` / `#C2CDD9` | Primary and body text |
| `ink-3` / `ink-4` | `#556579` / `#627287` | `#8E9DB0` / `#7D8CA0` | Secondary text, metadata. Both pass 4.5:1 on canvas |
| `ink-5` | `#94A3B8` | `#4D5E73` | Decorative only (icons, chevrons). Never text |
| `good` / `warn` / `bad` / `info` (+ `-bg`) | `#16835D` / `#B7791F` / `#C53D4B` / `#3267B2` | tuned lighter | State only, always with a text label. Amber text uses `warn-ink` `#8A5A12` |
| `chart-1/2/3` | `#1F5FD6` / navy / `#BFD2F3` | `#6EA0F5` / `#B8CFF7` / `#2A4366` | One series = one hue; context bars in `chart-3`, focus bar in `chart-1` |

Deviation from the supplied palette: secondary text was `#64748B` and muted text `#94A3B8`. On the `#F7F8FA` canvas these measure 4.48:1 and 2.41:1, below WCAG AA for 13 px text, so text uses the slightly deeper `ink-3`/`ink-4` and `#94A3B8` is kept for decorative icons.

### Type

Figtree (UI) and Geist Mono (identifiers, event names). Body 15 px; `text-xs` 13 px, `text-sm` 15 px; page titles 30–32 px bold. Tabular numerals (`.tabular`) for every figure.

| Role | Size / weight |
|---|---|
| Page title | 26–28 px, semibold, −0.02 em |
| Section heading | 17 px, semibold (15 px inside records) |
| Component heading | 14 px, medium |
| Body, table data | 13–14 px |
| Metadata, labels | 11.5–12.5 px |
| KPI | 32 px headline / 22 px secondary, semibold, tabular |

### Space, radius, elevation, motion

- 4 px grid (Tailwind spacing). Page gutter 32 px desktop, 24 px tablet, 16 px phone; content max 1440 px.
- Radius: 4 px (tags, small controls), 6 px (inputs, buttons, nav items), 8 px (panels, menus, dialogs). Nothing larger except pills and avatars.
- Elevation: borders first. `shadow-pop` for menus, dialogs, toasts; `shadow-panel` for side panels. No card shadows.
- Motion: 120–200 ms, ease-out for controls (sidebar width, panel slide, menu pop, fade). `prefers-reduced-motion` turns all of it off.
- Motion that carries meaning (`components/motion.tsx`, classes in `app/globals.css`):
  - `CountUp` counts every `Metric` up from zero; screen readers get the real value at once.
  - `LiveRefresh` on the Command Centre re-fetches server data every 60 s and when the tab regains focus, shows "Live · updated …", and refreshes on click.
  - `BumpCount` pulses header and sidebar badges when a count changes.
  - Charts grow in (`animate-grow-y`, `animate-grow-x`, staggered with `--i`).
  - Pages rise in (`animate-page`, keyed on the route); card groups use `stagger`; clickable cards use `lift` on hover.
  - Entrance animations use `backwards` fill so they leave no transform behind (keeps hover and fixed overlays working).
- Breakpoints: `sm` 640, `md` 768, `lg` 1024 (sidebar appears), `xl` 1280 (context panels sit beside content), `2xl` 1536.

## Components

| Component | Where | Notes |
|---|---|---|
| `PageHeader` | ui | Title, one meta line, actions. No eyebrows; the breadcrumb carries the domain |
| `Section` | ui | Heading + content, no box |
| `Card` / `Panel`, `CardHeader` | ui | Only for tables, forms and grouped records |
| `Metric` | ui | KPI with link to its records and a definition/source tooltip |
| `RecordHeader` | ui | Identity, status, metadata strip, actions. Used by students, cases |
| `Tabs`, `Segmented`, `Pagination`, `Breadcrumbs` | ui / shell | URL-driven, work without JavaScript |
| `Status`, `Priority`, `Badge` | ui | Dot + label for state; priority only emphasised when high/urgent |
| `Button`, `LinkButton`, `TextLink` | ui | primary, accent, secondary, ghost, danger; sm 28 px, md 32 px |
| `Field`, `Fieldset`, `control()`, `inputClass`, `selectClass`, `textareaClass` | ui | Required marker or "optional"; inline error shown by `:user-invalid` after interaction |
| `Empty`, `ErrorState`, `Skeleton`, `Note`, `Tooltip` | ui | Feedback states; `app/(app)/loading.tsx`, `error.tsx`, `not-found.tsx` use them |
| `Timeline`, `DescriptionList` | ui | Activity and metadata |
| `DataTable` | data-table | Search, filters, sort, column visibility, compact rows, selection, CSV export of visible rows, pagination, sticky header, row anchors. Layout remembered per table |
| `Menu`, `Drawer`, `Dialog` | overlays | Keyboard: arrows, Escape, focus trap, focus return |
| `BarChart`, `Funnel`, `Meter` | charts | Single hue, hover readout, hidden data table |
| `ActionForm`, `Submit`, `Toaster` | action-form | Pending spinner; results announced via `aria-live` |
| `Assistant` | assistant | MIHE Intelligence; labels each answer as from governed records or not |

## Shell

Navy sidebar 248 px / 64 px collapsed (`lg` and up), institutional groups that collapse and remember state, active item filled in primary blue. Below `lg` the same navigation opens as a drawer. Header 52 px: breadcrumbs, search (⌘K), quick-create, tasks, approvals, notifications, MIHE Intelligence panel (Ctrl + .), account menu with theme (Light / Dark / Auto) and sign-out. Synthetic data is flagged once, in the sidebar footer and the account menu.

## Rules

- Every screen has an operational purpose; every control performs a real, permission-checked action. No placeholders.
- Status colour is never the only signal.
- A figure links to its records only when the viewer may open them.
- Avoid: gradients, glass, decorative illustrations, icon tiles, emoji, welcome copy, repeated titles, a card around every block.
- Accessibility: WCAG 2.2 AA. Checked with axe-core on every main page in both themes (no violations at time of writing), visible focus rings, skip link, labelled controls, keyboard menus and palette.
