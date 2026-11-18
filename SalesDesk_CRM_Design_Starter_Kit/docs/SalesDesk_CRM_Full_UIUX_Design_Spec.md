# SalesDesk CRM — Complete Frontend UI/UX Design and Component Specification
**Edition:** v1.0 | **Date:** 2026-11-18 | **Status:** Design plan, not implemented code

## Scope at a glance
43 primary route/page designs, 16 key interaction designs, 72 reusable component types, 3 roles (Admin/Manager/Executive), and 5 responsive viewport profiles. Desktop and mobile use the same route logic but adapted layouts. Screens can have many states without additional unique route pages.

**Source priority:** Client requirements PDF is authoritative for business rules; the user-approved SalesDesk image is authoritative for visual direction. All numerical sample data in designs is demonstration content. When this file proposes an enhancement beyond the brief, it is explicitly labeled optional or subject to confirmation.

## Design tokens and fixed / fluid dimensions

| Token | Proposed value | Notes |
|---|---|---|
| `sidebar` | `#172348` | Navy navigation background |
| `primary` | `#6558DC` | Main CTA and selected navigation |
| `primary-hover` | `#5649CB` | Hover state |
| `background` | `#F6F7FC` | Main page canvas |
| `surface` | `#FFFFFF` | Cards, modals, tables |
| `border` | `#DCE1EE` | Visible but subtle separators |
| `text` | `#18213D` | Headings/body |
| `muted` | `#667085` | Secondary labels |
| `success` | `#28A76A` | Qualified/Won |
| `warning` | `#E3A02B` | Due soon |
| `danger` | `#DB5867` | Overdue/Lost |
| `radius-card` | `6px` | Panels and cards |
| `radius-input` | `5px` | Inputs/buttons |
| `radius-dialog` | `8px` | Modal, drawer header |
| `desktop-sidebar-width` | `224px` | At wide viewports |
| `desktop-topbar-height` | `64px` | Global header |
| `desktop-content-padding` | `24px` | Responsive; 16px near tablet |
| `mobile-topbar-height` | `56px` | Screen header |
| `mobile-bottom-nav` | `64–72px + safe area` | Sticky mobile navigation |
| `grid-gap` | `16px` | 12px on narrower layouts |

**Layout positioning:** Use relative grid/flex placement. Record optional X/Y *region bounds* only as QA annotations at a known reference viewport; do not pin production cards/buttons with absolute coordinates. Use width constraints, design tokens, proper wrapping, and fluid grids.

## Responsive profiles

| Profile | Reference viewport | Intended behavior |
|---|---|---|
| Large desktop | 1440×900 and 1920×1080 | Visible sidebar, fixed 64px header, 4-up KPIs, density-optimized tables. |
| Tablet landscape | 1024×768 | Narrow/collapsible sidebar, 2–3 KPI columns, horizontal board scrolling. |
| Tablet portrait | 768×1024 | Compact layout, fewer simultaneous panels, drawers for filters. |
| Mobile portrait | 390×844 and 360×800 | Bottom navigation, 1–2 KPI columns, record cards instead of broad tables. |
| Mobile landscape | 844×390 | Preserve keyboard reachability and vertical scroll; Kanban horizontal navigation. |

## Component library (72 reusable types)

### Application shell and navigation (10)
`AppShell`, `Sidebar`, `SidebarNavItem`, `SidebarGroup`, `Topbar`, `GlobalSearch`, `NotificationBell`, `UserMenu`, `MobileBottomNav`, `PageHeader`.

### Form and input primitives (15)
`Button`, `IconButton`, `TextInput`, `Textarea`, `NumberCurrencyInput`, `PhoneInput`, `Select`, `MultiSelect`, `DatePicker`, `DateTimePicker`, `Checkbox`, `RadioGroup`, `Switch`, `FormField`, `FormError`.

### Data and presentation (13)
`Panel`, `MetricCard`, `DataTable`, `MobileRecordCard`, `TableToolbar`, `Pagination`, `SortControl`, `FilterPopover`, `Tabs`, `Badge`, `Avatar`, `Tooltip`, `Divider`.

### Feedback, overlays and files (10)
`Dialog`, `ConfirmDialog`, `Drawer`, `Toast`, `LoadingSkeleton`, `EmptyState`, `ErrorState`, `PermissionDenied`, `FileUploader`, `ProgressBar`.

### CRM domain composites (16)
`LeadStatusBadge`, `LeadSourceBadge`, `LeadDetailHeader`, `LeadForm`, `OwnerAssigneePicker`, `DuplicateMatchAlert`, `ContactCard`, `CompanyCard`, `DealCard`, `KanbanColumn`, `KanbanBoard`, `StageHistory`, `ActivityTimeline`, `ActivityComposer`, `TaskCard`, `TaskForm`.

### Analytics composites (8)
`DateRangeFilter`, `FunnelChart`, `LeadSourceDonut`, `TargetProgressChart`, `TeamPerformanceTable`, `SalespersonScorecard`, `LossReasonChart`, `ForecastChart`.

**Clarification:** Components count distinct reusable component *types*. The number of component instances rendered per screen varies with data and screen size. Complex workflows below reuse these components and can be implemented as composed route-level modules.

## 43 detailed page specifications

Role convention: **All signed-in roles** means accessible only within each user’s record ownership scope; it does not mean all records are visible. Public authentication is separate.

### D01 · Login · P0
- **Access:** Public.
- **Main UI blocks:** Logo, email, password, show/hide control, validation and errors.
- **User actions:** Submit credentials; handle incorrect login and session state.
- **Desktop/mobile adaptation:** Centered desktop authentication panel; full-width mobile form.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D02 · Executive dashboard · P0
- **Access:** Executive.
- **Main UI blocks:** Own new leads, open deals, won value, tasks, personal target and activities.
- **User actions:** Change date range; open own leads/deals and tasks.
- **Desktop/mobile adaptation:** 4 desktop KPI cards; mobile 2 columns and stacked charts.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D03 · Manager dashboard · P0
- **Access:** Manager.
- **Main UI blocks:** Team KPI cards, sales funnel, source donut, target progress, performance table, tasks and recent activities.
- **User actions:** Filter date/team; open assigned records, team members and target details.
- **Desktop/mobile adaptation:** Desktop 4 KPIs + 3 chart panels; mobile stack with 2 KPIs per row.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D04 · Admin dashboard · P1
- **Access:** Admin.
- **Main UI blocks:** Company-wide KPIs, 3-team comparison, all pipelines, system alerts and reports.
- **User actions:** Filter all teams; drill into authorized reports/users.
- **Desktop/mobile adaptation:** Wide desktop summary; compact mobile cards and report links.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D05 · My Day · P0
- **Access:** All signed-in roles.
- **Main UI blocks:** Today tasks, overdue, meetings, follow-ups, due times, associated records.
- **User actions:** Complete task; open record; add follow-up; change date.
- **Desktop/mobile adaptation:** Desktop sections; mobile task-first list with sticky quick action.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D06 · Notification center · P1
- **Access:** All signed-in roles.
- **Main UI blocks:** Unread/read tabs, assignment alerts, reminders, @mentions.
- **User actions:** Mark read; open destination; filter unread.
- **Desktop/mobile adaptation:** Desktop dropdown linked to full page; mobile dedicated page.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D07 · Global search · P1
- **Access:** All signed-in roles.
- **Main UI blocks:** Search input, recent queries, grouped accessible results, empty/loading states.
- **User actions:** Search by name, phone, email, company; navigate to permitted records.
- **Desktop/mobile adaptation:** Desktop command palette; mobile full-screen search.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D08 · My profile · P2
- **Access:** All signed-in roles.
- **Main UI blocks:** Identity and account information, password fields, preferences.
- **User actions:** Edit permitted profile fields; change password.
- **Desktop/mobile adaptation:** 2-column desktop; one-column mobile.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D09 · Leads list · P0
- **Access:** All signed-in roles.
- **Main UI blocks:** Server-paginated table with columns name, phone, email, company, source, status, owner, created; search/filter toolbar.
- **User actions:** Search, sort, filter, bulk select, add, import, export; open lead.
- **Desktop/mobile adaptation:** Desktop table with optional details drawer; mobile record cards and filter sheet.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D10 · Lead detail · P0
- **Access:** All signed-in roles.
- **Main UI blocks:** Lead header, phone/email, source, status, owner, notes, activities, timeline, tasks and custom fields.
- **User actions:** Edit, reassign if authorized, qualify, convert, log activity, add follow-up.
- **Desktop/mobile adaptation:** Desktop detail + timeline panel; mobile stacked tabs and bottom primary action.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D11 · Add/edit lead · P0
- **Access:** All signed-in roles.
- **Main UI blocks:** Name, phone, email, company, source, notes, owner, custom fields and validation.
- **User actions:** Create/update; standardize phone; detect duplicate cross-lead/contact.
- **Desktop/mobile adaptation:** Desktop form panel/modal; mobile full-screen form.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D12 · Contacts list · P1
- **Access:** All signed-in roles.
- **Main UI blocks:** Searchable, paginated contact table with company/tags/owner and filter controls.
- **User actions:** Add, edit, open, filter, export; trigger merge when authorized.
- **Desktop/mobile adaptation:** Table to record cards on mobile.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D13 · Contact detail · P1
- **Access:** All signed-in roles.
- **Main UI blocks:** Contact profile, company, related deals, activities, tags, timeline.
- **User actions:** Edit, merge duplicates, add activity, navigate to related records.
- **Desktop/mobile adaptation:** Desktop tabs; mobile accordion/tabs.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D14 · Add/edit contact · P1
- **Access:** All signed-in roles.
- **Main UI blocks:** Name, phone, email, related company, tags and custom fields.
- **User actions:** Create/update; warn on duplicate contact/lead identifiers.
- **Desktop/mobile adaptation:** Multi-column desktop; single-column mobile.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D15 · Companies list · P1
- **Access:** All signed-in roles.
- **Main UI blocks:** Paginated companies table; counts for contacts/deals/activities.
- **User actions:** Search, filter, add, export; open company.
- **Desktop/mobile adaptation:** Desktop table; mobile company cards.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D16 · Company detail · P1
- **Access:** All signed-in roles.
- **Main UI blocks:** Company profile, linked contacts, linked deals, activity feed, attachments.
- **User actions:** Edit; add contact/deal; attach files; navigate linked records.
- **Desktop/mobile adaptation:** Desktop overview with tabs; mobile stacked panels.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D17 · Add/edit company · P1
- **Access:** All signed-in roles.
- **Main UI blocks:** Company identity and contact data, notes, custom fields.
- **User actions:** Create/update, validate and save.
- **Desktop/mobile adaptation:** Desktop modal/page; mobile full-screen form.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D18 · Deal pipeline Kanban · P0
- **Access:** All signed-in roles.
- **Main UI blocks:** Pipeline selector; stage columns with count and total BDT; deal cards.
- **User actions:** Drag stage if authorized; add/open deal; select pipeline; confirm Won/Lost.
- **Desktop/mobile adaptation:** Desktop multi-column board; mobile horizontally scrollable stage strips.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D19 · Deals list · P0
- **Access:** All signed-in roles.
- **Main UI blocks:** Paginated deals table; stage, value, contact, owner, expected close.
- **User actions:** Search/filter owner/stage/value/date; switch Kanban/List; export.
- **Desktop/mobile adaptation:** Desktop table; mobile cards and filter drawer.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D20 · Deal detail · P0
- **Access:** All signed-in roles.
- **Main UI blocks:** Deal header, precise BDT value, company, contact, pipeline, stage history, timeline, tasks, attachments.
- **User actions:** Edit; change stage; mark Won/Lost; attach file; log activity.
- **Desktop/mobile adaptation:** Desktop contextual action panel; mobile tabbed details.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D21 · Add/edit deal · P0
- **Access:** All signed-in roles.
- **Main UI blocks:** Title, pipeline, stage, contact, company, owner, BDT amount, close date, dynamic custom fields.
- **User actions:** Create/update; validate amount and relations.
- **Desktop/mobile adaptation:** Desktop wide form; mobile single-column.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D22 · Activities feed · P1
- **Access:** All signed-in roles.
- **Main UI blocks:** Chronological calls, meetings, emails and notes with record backlinks.
- **User actions:** Filter types; log activity; follow record links.
- **Desktop/mobile adaptation:** Desktop timeline+filters; mobile chronological feed.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D23 · Tasks list · P0
- **Access:** All signed-in roles.
- **Main UI blocks:** Today, overdue, upcoming, completed tasks; assignee and date filters.
- **User actions:** Add, assign, edit, complete; open source record.
- **Desktop/mobile adaptation:** Desktop data table/sections; mobile checklist cards.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D24 · Task detail · P1
- **Access:** All signed-in roles.
- **Main UI blocks:** Task title, details, owner, linked CRM record, due time, status.
- **User actions:** Edit, complete, reassign when permitted.
- **Desktop/mobile adaptation:** Desktop sheet; mobile full-screen view.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D25 · Meetings schedule · P2
- **Access:** All signed-in roles.
- **Main UI blocks:** Upcoming/today meetings, date navigation and linked contact/deal.
- **User actions:** View, log meeting outcome, open linked record.
- **Desktop/mobile adaptation:** Desktop agenda; mobile agenda list; calendar view optional.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D26 · Reports overview · P1
- **Access:** All signed-in roles.
- **Main UI blocks:** Report navigation, role-scoped KPI summary, date-range filter and export.
- **User actions:** Select report, apply date filters, export authorized CSV.
- **Desktop/mobile adaptation:** Desktop report tiles; mobile report card list.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D27 · Pipeline funnel report · P1
- **Access:** All signed-in roles.
- **Main UI blocks:** Stage funnel with deal counts and BDT sums, pipeline selector.
- **User actions:** Filter pipeline/date; export CSV; optional drill-down.
- **Desktop/mobile adaptation:** Large desktop visualization; mobile stacked bars/funnel.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D28 · Lead source report · P1
- **Access:** All signed-in roles.
- **Main UI blocks:** Source distribution, source-to-win conversion table and counts.
- **User actions:** Filter dates/source; export CSV.
- **Desktop/mobile adaptation:** Desktop chart+table; mobile stack.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D29 · Salesperson performance report · P1
- **Access:** Manager, Admin (Executive if own-only).
- **Main UI blocks:** Person-level leads, activities, won deals, revenue, win rate.
- **User actions:** Filter teams/person/date; export CSV.
- **Desktop/mobile adaptation:** Desktop comparative table; mobile ranking cards.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D30 · Sales targets · P1
- **Access:** Manager, Admin (Executive own progress).
- **Main UI blocks:** Monthly target vs achieved per salesperson, progress indicators.
- **User actions:** Manager/Admin set allowed monthly targets; filter month; export.
- **Desktop/mobile adaptation:** Desktop comparison chart+table; mobile progress cards.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D31 · Lost deal analysis · P1
- **Access:** All signed-in roles.
- **Main UI blocks:** Counts and BDT values by loss reason and pipeline.
- **User actions:** Filter month/pipeline; export CSV.
- **Desktop/mobile adaptation:** Desktop chart and reason table; mobile cards.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D32 · Sales forecast · P1
- **Access:** All signed-in roles.
- **Main UI blocks:** Expected close this/next month by stage, count and value.
- **User actions:** Filter date/pipeline; export CSV.
- **Desktop/mobile adaptation:** Desktop side-by-side comparison; mobile grouped cards.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D33 · Users directory · P1
- **Access:** Admin.
- **Main UI blocks:** User table with role, team, active/deactivated status and search.
- **User actions:** Create/edit user; begin deactivation; filter.
- **Desktop/mobile adaptation:** Desktop dense table; mobile person cards.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D34 · User and access detail · P1
- **Access:** Admin.
- **Main UI blocks:** User details, role/team settings, reassignment prerequisites.
- **User actions:** Change role/team; deactivate only after open work reassignment.
- **Desktop/mobile adaptation:** Desktop detail+confirmation; mobile sequential steps.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D35 · Teams management · P1
- **Access:** Admin.
- **Main UI blocks:** Three-team listing, users, manager, assigned roles.
- **User actions:** Create/edit teams, manage membership.
- **Desktop/mobile adaptation:** Desktop grid/table; mobile team cards.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D36 · Pipelines management · P1
- **Access:** Admin.
- **Main UI blocks:** Multiple pipelines, stage editor and stage ordering.
- **User actions:** Create/edit pipeline and stages; validate effects.
- **Desktop/mobile adaptation:** Desktop staged editor; mobile vertical stage list.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D37 · Custom fields builder · P1
- **Access:** Admin.
- **Main UI blocks:** Entity selector; text/number/date/dropdown/checkbox field options, required flag.
- **User actions:** Add/edit field; validate configuration; preview in forms/filters.
- **Desktop/mobile adaptation:** Desktop builder with preview; mobile stacked controls.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D38 · Import wizard · P1
- **Access:** Authorized users (confirm policy).
- **Main UI blocks:** Upload CSV/XLSX, map columns, choose duplicate policy, preview 10k-row batch.
- **User actions:** Validate, start background import; skip/update/create anyway per agreed policy.
- **Desktop/mobile adaptation:** Desktop multi-step wizard; mobile step-by-step flow.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D39 · Import jobs and results · P1
- **Access:** Authorized users (confirm policy).
- **Main UI blocks:** Running/completed/failed jobs; imported/updated/skipped/failed counts.
- **User actions:** Inspect job; download failed rows; refresh status.
- **Desktop/mobile adaptation:** Desktop jobs table; mobile status cards.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D40 · Automation rule builder · P2 optional
- **Access:** Admin.
- **Main UI blocks:** When/If/Then conditions, trigger/action selection, enabled state.
- **User actions:** Create/update/disable optional automations.
- **Desktop/mobile adaptation:** Desktop rule composer; mobile stepper.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D41 · Audit log · P1
- **Access:** Admin.
- **Main UI blocks:** Timestamped actor/entity/action old vs new values; filters.
- **User actions:** Search/filter audit history; inspect detail.
- **Desktop/mobile adaptation:** Desktop table; mobile chronological cards.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D42 · Trash and restore · P1
- **Access:** Admin.
- **Main UI blocks:** Soft-deleted records, deleted at, remaining restore window.
- **User actions:** Restore records within 30 days per policy.
- **Desktop/mobile adaptation:** Desktop table; mobile cards.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

### D43 · System settings · P2
- **Access:** Admin.
- **Main UI blocks:** General options and supported configuration; BDT/time-zone conventions.
- **User actions:** Update supported CRM config; do not expose arbitrary options.
- **Desktop/mobile adaptation:** Desktop section navigation; mobile list.
- **Required system states:** Initial loading, valid data, empty results, validation error, API error, and permission-aware presentation; provide meaningful success feedback for mutations.

## 16 key workflow/overlay designs

- **I01 — Create follow-up task:** Open from record/My Day; choose due date/time, record and assignee; validate; save.
- **I02 — Log activity:** Choose Call/Meeting/Email/Note; show correct inputs and call outcome where needed.
- **I03 — Owner reassignment:** Select allowed owner; confirm; update history; detect and surface stale/concurrent updates.
- **I04 — Duplicate warning:** Show safe existing-record information and owner; block unauthorized creation.
- **I05 — Lead qualify/unqualify:** Update to Qualified/Unqualified; require unqualified reason.
- **I06 — Lead conversion wizard:** Create/contact/company and optional deal atomically, preserving lead history.
- **I07 — Mark deal Won:** Confirm change, respect closed-stage permissions, append stage history.
- **I08 — Mark deal Lost:** Require reason: Price, Competitor, No Budget, No Response, Other.
- **I09 — Merge contacts:** Compare duplicates; choose surviving values; retain histories.
- **I10 — Upload attachment:** Deal/company only; max 10 MB per file; show progress/errors.
- **I11 — Import duplicate resolution:** Choose skip, update existing or create anyway; reconcile against global unique identity policy with client.
- **I12 — Advanced filters:** Set and clear search/status/source/owner/date; preserve state on detail navigation.
- **I13 — Custom field editor:** Select entity/type, set required flag and dropdown options; preview.
- **I14 — Deactivate user:** Reassign all open leads, deals and tasks before deactivation can finish.
- **I15 — Delete and restore confirmation:** Soft deletion; Admin can restore within 30 days; confirm destructive action.
- **I16 — Access denied/concurrency error:** No confidential record details in 403; explain stale-change and retry path.

## Role and authorization contract

| Role | Record scope | Important restrictions |
|---|---|---|
| Sales Executive | Only owned leads, contacts, deals, tasks | Cannot inspect another executive’s records, even by URL/export/search. |
| Sales Manager | Records owned by own team | Can reassign within team and set team targets; cannot inspect other teams. |
| Admin | All company records | Manages accounts/teams/pipelines/custom fields, can view audit log, restore deleted records and reopen closed deals. |

Permission checks must run on the **backend and every data-access operation**; hiding UI controls is supplemental only. Record assignment changes must protect against concurrent edits. Sensitive duplicate-discovery UI must respect read permissions.

## Important client business rules and operational requirements

- Lead status is New, Contacted, Qualified, Unqualified; require a reason for Unqualified.
- Deal stages default to New → Contacted → Proposal Sent → Negotiation → Won/Lost; allow multiple admin-configured pipelines.
- Deal Lost requires a reason (Price, Competitor, No Budget, No Response, Other). Non-admins cannot reopen Won/Lost.
- Every lead/deal has exactly one owner; optimistic concurrency or equivalent protection must resolve simultaneous reassignments.
- Cross-lead/contact phone or email uniqueness must be enforced (with client clarification for the import `create anyway` option).
- Lead conversion preserves history and creates Contact + Company and optionally Deal in one controlled flow.
- Each company supports multiple contacts and linked deals/activities.
- Custom fields support text, number, date, dropdown, checkbox; must appear in forms, detail views and list filters; support required fields.
- Files on company/deal have a 10 MB per-file limit.
- Import CSV/XLSX with up to 10,000 rows, background processing, mapping, duplicate resolution, results and failed-row download.
- Fast server-side lead queries and pagination for 100,000 leads.
- Email/in-app task reminder 30 minutes before due time plus assignment/@mention in-app notifications.
- All values are in BDT and stored with decimal-safe backend types; timestamps displayed in Asia/Dhaka; normalize +880 phone numbers.
- Soft delete contacts/leads/companies/deals; Admin restore within 30 days; audit create/edit/assignment/delete with old/new value.
- Export respects current permission scope and filters.
- No Gmail/Outlook inbox sync, WhatsApp, SMS integration, invoicing, built-in support ticketing, native mobile app, multi-tenancy or Bangla localization in initial scope.
- Automation rule builder is explicitly nice-to-have, not a reason to delay required functionality.

## Suggested frontend execution sequence

1. Establish design system, responsive AppShell, routes, 3 demo roles and 72-component registry. Do not implement all components blindly: implement shared types as they are needed.
2. Implement D03 Manager Dashboard + D05 My Day in desktop/mobile, with mock data and screenshot baseline.
3. Implement D09–D11 Leads + duplicate/convert flows, then D12–D17 Contacts and Companies.
4. Implement D18–D21 Deals + Kanban + closing rules, and D22–D25 Activities/Tasks.
5. Implement D33–D39 core Admin settings/custom fields/import while backend is developed in parallel.
6. Implement D26–D32 reporting, then audit/restore and optional automation.
7. Replace mock adapters with typed API services; add permission, import and browser responsiveness tests.

## Agent execution contract (Codex / Antigravity)

- Treat this file as a design inventory, not automatically as verified business behavior. Re-read the client PDF for binding rules and ask about conflicts.
- One agent owns edits to a file at a time. Record decisions in `docs/decisions.md`; keep commits small.
- Scaffold React + TS + Vite with Tailwind CSS, shadcn/ui, React Router, TanStack Query, TanStack Table, React Hook Form/Zod, dnd-kit, Recharts, Vitest and Playwright as appropriate.
- Implement accessible states for buttons, dialogs, input validation, keyboard navigation and focus management.
- Build all routes with real navigation and honest mock-data labels. No fake backend-saving success.
- Capture and review 1440×900, 1024×768, 390×844 and 360×800 screenshots for every high-priority page.
- Check for horizontal overflow, broken empty states, roles/permissions, duplicate messages, date/BDT formatting and loading/error states.

## Image references included in package

- `reference/SalesDesk CRM UI Design Showcase.png`: user-approved master visual direction (reduce corner radii).
- `images/01-desktop-manager-dashboard.png`: full-size desktop dashboard concept.
- `images/02-mobile-sales-dashboard.png`: full-size mobile dashboard concept.
- `images/03-uiux-design-board.png`: broad workflow and screen board; visual guidance only.
- `images/04-component-and-screen-overview.png`: cross-screen overview; visual guidance only.

## Important design limitations

- AI-generated screen images may contain placeholder or inconsistent microcopy, figures and controls. Always apply the specification and the client PDF when implementing.
- Neither a screenshot nor a UI prototype proves that the backend enforces record-level permissions, concurrency, decimal arithmetic or import correctness.
- Counts in this plan are intended as a manageable architecture baseline; they may change as the implementation is reviewed.
