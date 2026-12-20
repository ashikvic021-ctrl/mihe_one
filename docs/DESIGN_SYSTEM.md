# Design system

An original, premium, light-first enterprise interface for MIHE, with an optional dark mode. Tokens live in `app/globals.css`; primitives in `components/ui.tsx`.

## Tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| `navy` | `#102740` | `#102740` | Brand, sidebar, primary buttons |
| `teal` | `#0D8B8B` | `#2BB3B1` | Accent, active states, data marks, links |
| `bg` | `#F5F7FA` | `#0B192D` | Page background |
| `surface` / `surface-2` | `#FFFFFF` / `#F0F3F7` | `#102238` / `#142A44` | Cards, hover rows |
| `line` / `line-strong` | `#E2E7EE` / `#CBD3DE` | `#1F3654` / `#2B4A70` | Borders, inputs |
| `ink` / `ink-2` / `ink-3` | `#0F1C2B` / `#3D4B5C` / `#5F6D7E` | `#E8EEF6` / `#B8C4D3` / `#8B9BB0` | Text hierarchy |
| `good` / `warn` / `bad` (+ `-bg`) | green / amber / red | lighter variants | Status only — always with a text label |

Typography: **Inter** (UI) and **JetBrains Mono** (codes, event names). Radius 8–12 px. Elevation: borders first, shadows only for overlays.

## Components

PageHeader (eyebrow = domain), Card + CardHeader, Badge / StatusBadge (one status vocabulary across modules), Button variants (primary, accent, secondary, ghost, danger), Table (compact, hover rows), Tabs (saved views via URL), Empty state, ActionForm + Submit (pending state, toaster result), command palette, toaster.

## Layout

Collapsible sidebar · top bar with universal search · content max 1400 px · main + contextual side panel (`minmax(0,1fr) 320–340px`). Mobile: horizontal section strip, single column.

## Rules

- Every screen has an operational purpose; every button performs its action.
- Status colour is never the only signal (labels on every badge).
- Synthetic data is labelled.
- No decorative animation; `prefers-reduced-motion` is respected.
- Charts: one series → one hue (teal/navy), labels in text inks, value on hover, no dual axes.
- Accessibility target WCAG 2.2 AA: visible focus rings, skip link, labelled controls, `aria-live` results, keyboard command palette.
