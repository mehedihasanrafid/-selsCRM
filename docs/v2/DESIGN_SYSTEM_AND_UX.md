# SalesDesk CRM V2 — Complete Design System, Components & Accessibility Guide

---

## 1. Color Palette & Dual-Theme Token Architecture

SalesDesk CRM V2 uses **class-based dark mode** (`darkMode: 'class'` in `tailwind.config.js`), toggled explicitly by `useThemeMode.ts` (`html.dark` persisted in `localStorage['salesdesk_v2_theme']`). This guarantees Light mode stays high-contrast even when the user's operating system prefers dark mode.

| Semantic Token | Light Mode (`:root`) | Dark Mode (`html.dark`) | Usage |
|---|---|---|---|
| `--color-sidebar` | `#172348` | `#172348` | Deep navy primary navigation rail |
| `--color-primary` | `#6558DC` | `#6558DC` | Primary CTA buttons, active tabs, chart highlights |
| `--color-primary-hover` | `#5649CB` | `#5649CB` | Hover state for primary actions |
| `--color-background` | `#F6F7FC` | `#0B1120` | Application canvas background |
| `--color-surface` | `#FFFFFF` | `#182238` / `#131C31` | Cards, panels, tables, modal dialogs |
| `--color-border` | `#DCE1EE` | `#445269` / `#26334D` | Crisp 1px hairlines, table dividers, input borders |
| `--color-text` | `#18213D` | `#F2F5FA` / `#F8FAFC` | Primary headings, labels, tabular metrics |
| `--color-muted` | `#667085` | `#B6C1D2` / `#94A3B8` | Secondary captions, table headers, timestamps |
| `--link` | `#5141BA` | `#B8ADFF` | Inline links and focus-visible rings |
| `--color-success` | `#15803D` | `#86EFAC` | Won badges, completion notices, positive attainment |
| `--color-warning` | `#B45309` | `#FCD34D` | At-risk deal badges, pending warnings |
| `--color-danger` | `#DC2626` | `#FFADB8` / `#FCA5A5` | Lost badges, validation alerts, destructive prompts |

### Typography, Geometry & Breakpoints
- **Font Stack:** `Inter, system-ui, -apple-system, sans-serif` with `font-variant-numeric: tabular-nums` on all KPI numbers, BDT amounts, and tables.
- **Radii:** Panels/Modals `8px`, Cards `6px`, Inputs/Buttons `5px`, Status Pills `999px`.
- **Responsive Breakpoints:** Desktop expanded rail (`240px`) / compact rail (`64px`) above `760px`; dedicated 5-action mobile bottom navigation + **More** modal at `≤ 760px` with `≥ 44px` minimum touch targets.

---

## 2. Shell, Navigation & Portaled Dialog System

- **Role-Aware Grouped Sidebar (`frontend/src/app/live/LiveApp.tsx`):**
  - **Workspace:** Overview, My Day, Tasks, Meetings, Activities, Notifications.
  - **CRM:** Leads, Contacts, Companies, Deals, Reports, Imports.
  - **Administration:** Users & Teams, Pipelines, Custom Fields, Automations, Audit Log *(Admin only)*, Trash *(Admin only)*, Settings.
- **Native Accessible `<dialog>` Modals (`frontend/src/shared/ui/Modal.tsx` + `.live-modal` in `frontend/src/styles/live.css`):**
  - Portaled to `document.body` via `createPortal` using `dialog.showModal()` for true browser top-layer stacking and native keyboard focus containment.
  - Supports `Escape` dismissal, outside-backdrop click dismissal, blurred backdrop (`backdrop-filter: blur(2px)`), and `maxWidth` sizes (`sm`, `md`, `lg`, `xl`, `2xl`).
  - Dedicated `.live-modal` CSS ensures every form inside a portaled live dialog renders with consistent grid spacing, labeled inputs, primary/secondary footer actions, and Light/Dark contrast.

---

## 3. Reusable Component Inventory

| Category | Component(s) | Location | Live V2 Usage |
|---|---|---|---|
| **SVG Data Visualizations** | `FunnelChartSVG`, `LeadSourceDonutSVG`, `StageBarChartSVG` | `frontend/src/shared/charts/` | Overview (`/dashboard`) & Reports (`/reports`); zero external chart dependencies, dark-mode compatible. |
| **Deals & CPQ** | `DealKanbanBoard`, `DealPipelineSummary`, `DealCloseModals`, `DealQuotationBuilder` | `frontend/src/features/deals/components/` | Deals Kanban/List workspace (`/deals`) & Deal Detail Quotation tab (`/deals/:id`). |
| **Calendar & Work** | `WeeklyCalendarGrid`, `LiveTimeline`, `LiveAttachments` | `frontend/src/features/meetings/components/`, `frontend/src/features/activities/components/` | Weekly interactive meetings grid (`/meetings`), linked timelines & real file upload/download on Leads, Companies, Deals. |
| **Customers** | `CustomerEditor`, `ContactMergeModal`, `CompanyOrgChart` | `frontend/src/features/contacts/`, `frontend/src/features/companies/components/` | Scoped Contact/Company create & edit, duplicate merge (`/contacts`), Account 360° Org Chart (`/companies/:id`). |
| **Core UI Kit** | `Modal`, `Button`, `TextInput`, `Select`, `Card`, `Badge` | `frontend/src/shared/ui/` | Shared across polished modals (e.g., Schedule Client Meeting, Outcome, Quotation Builder, Org Chart). |
| **Utilities** | `dates.ts` (`dhakaDateKey`, `shiftDate`, `clockTime`), `formatters.ts` (`formatBDT`, `formatFileSize`), `identity.ts` | `frontend/src/shared/utils/` | Timezone-independent Bangladesh calendar math and BDT currency formatting. |

---

## 4. Accessibility & UX Verification

| WCAG / Heuristic Area | V2 Implementation & Evidence | Remaining Check |
|---|---|---|
| **Automated Accessibility Scans** | **0 axe-core violations** across 14 automated desktop scans (7 authenticated routes × Light & Dark themes at `1440px`). | Expand scans to newly added admin & Kanban interactive states. |
| **Keyboard Navigation & Focus** | `Skip to content` link, `3px` `:focus-visible` outline, `Ctrl/Cmd + K` search shortcut, `Escape` closes native modals, keyboard/touch `<select>` fallback for deal stage moves alongside Kanban drag-and-drop. | Full keyboard-only end-to-end journey & screen reader verification. |
| **Error Prevention & Feedback** | Required field indicators, client + server validation alerts (`role="alert"`), optimistic conflict banners, pending disabled submit buttons, and explicit confirmation modals for destructive purges/deactivations. | Associate `aria-describedby` on all server field errors. |
| **Responsive & Motion Safety** | Verified at `1440px`, `1280px`, `768px`, and `390px` with zero document horizontal overflow; respects `prefers-reduced-motion: reduce`. | Manual `200%` browser zoom sweep. |
