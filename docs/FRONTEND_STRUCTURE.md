# SalesDesk CRM — Frontend Architecture Guide

This document describes the modular React + TypeScript frontend structure of **SalesDesk CRM**.

---

## 1. Final Folder Structure

```text
frontend/src/
├── main.tsx                                   # Application bootstrap entry point
├── app/
│   ├── App.tsx                                # Top-level App component composing providers & router
│   ├── AppProviders.tsx                       # Mounts CRMProvider and BrowserRouter
│   └── AppRouter.tsx                          # Central route declarations for all 24 routes
│
├── config/
│   └── navigation.ts                          # Typed navigation items (main sales nav & workspace/admin nav)
│
├── layouts/
│   └── app-shell/
│       ├── AppShell.tsx                       # Composes sidebar, topbar, mobile nav, global search, and toasts
│       ├── DesktopSidebar.tsx                 # Collapsible desktop sidebar with hover/focus overlay preview
│       ├── MobileNavigation.tsx               # Mobile header (56px), slide-out drawer, and bottom nav (64px)
│       ├── Topbar.tsx                         # Desktop topbar (64px) with sidebar toggle & quick actions
│       ├── GlobalSearch.tsx                   # Command palette modal (Ctrl+K) searching across CRM entities
│       ├── NotificationMenu.tsx               # Topbar notification bell & dropdown list
│       ├── PersonaScopeControls.tsx           # Role persona & data visibility scope switcher dropdown
│       ├── UserMenu.tsx                       # User profile & session actions dropdown
│       ├── ToastViewport.tsx                  # Floating toast notification stack
│       └── hooks/
│           ├── useSidebarState.ts             # Persists salesdesk_v2_sidebar_collapsed & manages hover/focus state
│           └── useThemeMode.ts                # Persists salesdesk_v2_theme & toggles html.dark class
│
├── features/
│   ├── leads/
│   │   ├── pages/
│   │   │   ├── LeadsPage.tsx                  # /leads — Leads directory with saved views, filters & pagination
│   │   │   └── LeadDetailPage.tsx             # /leads/:id — 3-column lead detail, activity timeline & conversion
│   │   ├── components/
│   │   │   ├── SavedLeadViews.tsx             # Built-in & custom saved lead views bar + Save View dialog
│   │   │   ├── LeadToolbar.tsx                # Search bar, filter chips, bulk actions & mobile filter drawer
│   │   │   ├── LeadFilterControls.tsx         # Status, Source, Owner, Created date (UTC+6) & Sort controls
│   │   │   ├── LeadViewOverlay.tsx            # Accessible portal modal/drawer with focus trap & scroll lock
│   │   │   ├── LeadTable.tsx                  # Desktop leads table with bulk selection & quick preview trigger
│   │   │   ├── LeadCards.tsx                  # Mobile lead record cards
│   │   │   ├── LeadPagination.tsx             # Page size selector & pagination controls
│   │   │   ├── LeadPreviewDrawer.tsx          # Slide-over lead preview & quick status switcher
│   │   │   └── LeadForm.tsx                   # Add Lead modal with +880 duplicate detection & custom fields
│   │   ├── hooks/
│   │   │   ├── useLeadList.ts                 # Filtering, active filter chips, pagination & selection state
│   │   │   └── useSavedLeadViews.ts           # User-scoped saved lead views & duplicate-name validation
│   │   └── model/
│   │       ├── leadFilters.ts                 # Pure lead filtering, Bangladesh (Asia/Dhaka) date bounds & sorting
│   │       └── leadViewStorage.ts             # Saved view storage key & localStorage read/write helpers
│   │
│   ├── deals/
│   │   ├── pages/
│   │   │   ├── DealsPage.tsx                  # /deals — Multi-pipeline Kanban board & list view
│   │   │   └── DealDetailPage.tsx             # /deals/:id — Deal detail, stage bar, CPQ quote builder & timeline
│   │   └── components/
│   │       ├── DealPipelineSummary.tsx        # Pipeline value, weighted forecast, won revenue & avg deal KPIs
│   │       ├── DealKanbanBoard.tsx            # Drag-and-drop stage columns & deal cards
│   │       ├── DealListTable.tsx              # Tabular deal list view
│   │       ├── DealFormModal.tsx              # Add Deal modal with custom fields
│   │       ├── DealCloseModals.tsx            # Confirm Deal Won & Mark Deal Lost modals
│   │       └── DealQuotationBuilder.tsx       # Interactive BDT CPQ line-item quotation builder & formal preview
│   │
│   ├── contacts/
│   │   ├── pages/
│   │   │   ├── ContactsPage.tsx               # /contacts — Contacts directory, CSV export & duplicate merge
│   │   │   └── ContactDetailPage.tsx          # /contacts/:id — Contact profile & linked deals
│   │   └── components/
│   │       ├── ContactFormModal.tsx           # Add Contact modal with cross-entity duplicate check
│   │       └── ContactMergeModal.tsx          # Merge Duplicate Contacts modal (I09)
│   │
│   ├── companies/
│   │   ├── pages/
│   │   │   ├── CompaniesPage.tsx              # /companies — Corporate accounts grid & search
│   │   │   └── CompanyDetailPage.tsx          # /companies/:id — Account 360° overview, lifecycle & attachments
│   │   └── components/
│   │       ├── CompanyFormModal.tsx           # Add Company modal
│   │       └── CompanyOrgChart.tsx            # Account 360° buying committee & stakeholder org chart
│   │
│   ├── activities/
│   │   ├── pages/
│   │   │   └── ActivitiesPage.tsx             # /activities — Chronological activity feed
│   │   └── components/
│   │       └── LogActivityModal.tsx           # Log Activity modal with Smart Sales Template picker
│   │
│   ├── tasks/
│   │   ├── pages/
│   │   │   └── TasksPage.tsx                  # /tasks — Tasks & follow-ups list
│   │   └── components/
│   │       ├── TaskDetailModal.tsx            # Task detail sheet (D24)
│   │       └── TaskFormModal.tsx              # Schedule New Task modal (I01)
│   │
│   ├── meetings/
│   │   ├── pages/
│   │   │   └── MeetingsPage.tsx               # /meetings — Weekly calendar grid & agenda list
│   │   └── components/
│   │       ├── WeeklyCalendarGrid.tsx         # Interactive time-slot calendar grid (Mon–Fri, Asia/Dhaka)
│   │       └── MeetingModals.tsx              # Schedule Meeting & Log Meeting Outcome modals
│   │
│   ├── dashboard/
│   │   └── pages/
│   │       ├── DashboardPage.tsx              # /dashboard — Role-adapted KPI dashboard, funnel & team table
│   │       └── MyDayPage.tsx                  # /my-day — Daily agenda (overdue tasks, meetings & follow-ups)
│   │
│   ├── reports/
│   │   └── pages/
│   │       └── ReportsPage.tsx                # /reports — 7 analytical reports & monthly quota target setting
│   │
│   ├── users-teams/
│   │   └── pages/
│   │       └── UsersTeamsPage.tsx             # /users — Users directory, 3-team hierarchy, roles & deactivation
│   │
│   ├── pipelines/
│   │   └── pages/
│   │       └── PipelinesPage.tsx              # /pipelines — Multi-pipeline stage configuration & ordering
│   │
│   ├── custom-fields/
│   │   └── pages/
│   │       └── CustomFieldsPage.tsx           # /custom-fields — Dynamic custom fields schema builder
│   │
│   ├── import-export/
│   │   └── pages/
│   │       └── ImportExportPage.tsx           # /import — 3-step CSV/XLSX import wizard & job history
│   │
│   ├── notifications/
│   │   └── pages/
│   │       └── NotificationsPage.tsx          # /notifications — Notification center & category filters
│   │
│   ├── auth/
│   │   └── pages/
│   │       └── LoginPage.tsx                  # /login — Corporate sign-in & quick demo persona switcher
│   │
│   ├── profile/
│   │   └── pages/
│   │       └── ProfilePage.tsx                # /profile — Personal identity, password & regional preferences
│   │
│   ├── settings/
│   │   └── pages/
│   │       ├── SettingsPage.tsx               # /settings — Regional policies & relational DB schema inventory
│   │       ├── AutomationsPage.tsx            # /automations — When / If / Then workflow rule builder
│   │       ├── AuditLogPage.tsx               # /audit — Immutable system audit log
│   │       └── TrashPage.tsx                  # /trash — Soft-deleted records & 30-day restore
│   │
│   └── landing/
│       └── pages/
│           └── LandingPage.tsx                # / and /landing — Public product marketing & interactive demo launcher
│
├── state/
│   └── crm/
│       ├── CRMContext.ts                      # CRMContextType interface & React context definition
│       ├── CRMProvider.tsx                    # Authoritative CRM state provider composing storage, selectors & actions
│       ├── useCRM.ts                          # Public useCRM() hook
│       ├── selectors/
│       │   └── visibilitySelectors.ts         # Role/team record visibility & cross-entity duplicate matching
│       ├── actions/
│       │   ├── leadContactCompanyActions.ts   # Lead CRUD, qualify/unqualify, convert, Contact & Company actions
│       │   ├── dealActions.ts                 # Deal CRUD, stage movement, Won/Lost transitions
│       │   ├── taskMeetingActivityActions.ts  # Task, Meeting, Activity, Attachment & Notification actions
│       │   └── adminActions.ts                # Users, Teams, Pipelines, Custom Fields, Trash, Import & Automations
│       └── persistence/
│           └── crmStorage.ts                  # localStorage persistence (salesdesk_v2_*) & JSON DB seed export
│
├── shared/
│   ├── ui/
│   │   ├── Button.tsx                         # Button & IconButton primitives
│   │   ├── Badge.tsx                          # Badge & LeadStatusBadge primitives
│   │   ├── Card.tsx                           # Card container primitive
│   │   ├── Input.tsx                          # TextInput & Select form controls
│   │   ├── Modal.tsx                          # Standard dialog modal
│   │   ├── Feedback.tsx                       # DuplicateMatchAlert, PermissionDenied & EmptyState
│   │   ├── CustomFieldsFormSection.tsx        # Dynamic custom fields renderer for entity forms
│   │   ├── AttachmentManager.tsx              # File attachment list & uploader (10 MB limit)
│   │   ├── SalesTemplatePicker.tsx            # Smart sales email & call script template selector
│   │   └── index.ts                           # Barrel export for shared UI components
│   ├── charts/
│   │   ├── FunnelChartSVG.tsx                 # Tapered SVG sales funnel chart
│   │   ├── LeadSourceDonutSVG.tsx             # Multi-segment SVG donut chart
│   │   ├── StageBarChartSVG.tsx               # Pipeline stage vertical bar chart
│   │   └── index.ts                           # Barrel export for shared charts
│   └── utils/
│       └── formatters.ts                      # cn, formatBDT (Lakhs/Crores), formatDate, normalizeBDPhone, exportToCSV
│
├── data/
│   └── seeds/
│       ├── usersTeamsSeed.ts                  # SEED_USERS & SEED_TEAMS
│       ├── pipelinesSeed.ts                   # SEED_PIPELINES
│       ├── leadsSeed.ts                       # SEED_LEADS
│       ├── contactsCompaniesSeed.ts           # SEED_CONTACTS & SEED_COMPANIES
│       ├── dealsSeed.ts                       # SEED_DEALS
│       ├── activitiesTasksSeed.ts             # SEED_TASKS, SEED_MEETINGS & SEED_ACTIVITIES
│       ├── systemSeed.ts                      # SEED_ATTACHMENTS, SEED_CUSTOM_FIELDS, SEED_AUTOMATIONS, SEED_AUDIT_LOGS
│       └── index.ts                           # Barrel export for all seed datasets
│
├── styles/
│   └── index.css                              # Global Tailwind directives, design tokens & dark mode overrides
└── types/
    └── index.ts                               # Core TypeScript domain interfaces
```

---

## 2. Main Route Entry Files

All routes are declared in `frontend/src/app/AppRouter.tsx`:

| Route Path | Page Component | File Location |
| :--- | :--- | :--- |
| `/` & `/landing` | `LandingPage` | `frontend/src/features/landing/pages/LandingPage.tsx` |
| `/login` | `LoginPage` | `frontend/src/features/auth/pages/LoginPage.tsx` |
| `/dashboard` | `DashboardPage` | `frontend/src/features/dashboard/pages/DashboardPage.tsx` |
| `/my-day` | `MyDayPage` | `frontend/src/features/dashboard/pages/MyDayPage.tsx` |
| `/notifications` | `NotificationsPage` | `frontend/src/features/notifications/pages/NotificationsPage.tsx` |
| `/profile` | `ProfilePage` | `frontend/src/features/profile/pages/ProfilePage.tsx` |
| `/leads` | `LeadsPage` | `frontend/src/features/leads/pages/LeadsPage.tsx` |
| `/leads/:id` | `LeadDetailPage` | `frontend/src/features/leads/pages/LeadDetailPage.tsx` |
| `/contacts` | `ContactsPage` | `frontend/src/features/contacts/pages/ContactsPage.tsx` |
| `/contacts/:id` | `ContactDetailPage` | `frontend/src/features/contacts/pages/ContactDetailPage.tsx` |
| `/companies` | `CompaniesPage` | `frontend/src/features/companies/pages/CompaniesPage.tsx` |
| `/companies/:id` | `CompanyDetailPage` | `frontend/src/features/companies/pages/CompanyDetailPage.tsx` |
| `/deals` | `DealsPage` | `frontend/src/features/deals/pages/DealsPage.tsx` |
| `/deals/:id` | `DealDetailPage` | `frontend/src/features/deals/pages/DealDetailPage.tsx` |
| `/activities` | `ActivitiesPage` | `frontend/src/features/activities/pages/ActivitiesPage.tsx` |
| `/tasks` | `TasksPage` | `frontend/src/features/tasks/pages/TasksPage.tsx` |
| `/meetings` | `MeetingsPage` | `frontend/src/features/meetings/pages/MeetingsPage.tsx` |
| `/reports` | `ReportsPage` | `frontend/src/features/reports/pages/ReportsPage.tsx` |
| `/users` | `UsersTeamsPage` | `frontend/src/features/users-teams/pages/UsersTeamsPage.tsx` |
| `/pipelines` | `PipelinesPage` | `frontend/src/features/pipelines/pages/PipelinesPage.tsx` |
| `/custom-fields` | `CustomFieldsPage` | `frontend/src/features/custom-fields/pages/CustomFieldsPage.tsx` |
| `/import` | `ImportExportPage` | `frontend/src/features/import-export/pages/ImportExportPage.tsx` |
| `/automations` | `AutomationsPage` | `frontend/src/features/settings/pages/AutomationsPage.tsx` |
| `/audit` | `AuditLogPage` | `frontend/src/features/settings/pages/AuditLogPage.tsx` |
| `/trash` | `TrashPage` | `frontend/src/features/settings/pages/TrashPage.tsx` |
| `/settings` | `SettingsPage` | `frontend/src/features/settings/pages/SettingsPage.tsx` |

---

## 3. Old-to-New Path Mapping for Major Moved Files

| Old Path | New Path(s) |
| :--- | :--- |
| `src/App.tsx` | `frontend/src/app/App.tsx`, `frontend/src/app/AppProviders.tsx`, `frontend/src/app/AppRouter.tsx` |
| `src/index.css` | `frontend/src/styles/index.css` |
| `src/components/layout/AppShell.tsx` | `frontend/src/layouts/app-shell/AppShell.tsx`, `DesktopSidebar.tsx`, `Topbar.tsx`, `MobileNavigation.tsx`, `GlobalSearch.tsx`, `NotificationMenu.tsx`, `UserMenu.tsx`, `PersonaScopeControls.tsx`, `ToastViewport.tsx`, `hooks/useSidebarState.ts`, `hooks/useThemeMode.ts` |
| `src/components/common/UIComponents.tsx` | `frontend/src/shared/ui/Button.tsx`, `Badge.tsx`, `Card.tsx`, `Input.tsx`, `Modal.tsx`, `Feedback.tsx`, `CustomFieldsFormSection.tsx`, `AttachmentManager.tsx`, `SalesTemplatePicker.tsx`, `index.ts` |
| `src/components/common/Charts.tsx` | `frontend/src/shared/charts/FunnelChartSVG.tsx`, `LeadSourceDonutSVG.tsx`, `StageBarChartSVG.tsx`, `index.ts` |
| `src/utils/formatters.ts` | `frontend/src/shared/utils/formatters.ts` |
| `src/utils/leadViews.ts` | `frontend/src/features/leads/model/leadFilters.ts`, `frontend/src/features/leads/model/leadViewStorage.ts` |
| `src/components/leads/LeadFilters.tsx` | `frontend/src/features/leads/components/LeadFilterControls.tsx`, `frontend/src/features/leads/components/LeadViewOverlay.tsx` |
| `src/context/CRMContext.tsx` | `frontend/src/state/crm/CRMContext.ts`, `CRMProvider.tsx`, `useCRM.ts`, `persistence/crmStorage.ts`, `selectors/visibilitySelectors.ts`, `actions/*` |
| `src/data/seedData.ts` | `frontend/src/data/seeds/usersTeamsSeed.ts`, `pipelinesSeed.ts`, `leadsSeed.ts`, `contactsCompaniesSeed.ts`, `dealsSeed.ts`, `activitiesTasksSeed.ts`, `systemSeed.ts`, `index.ts` |
| `src/views/LeadsView.tsx` | `frontend/src/features/leads/pages/LeadsPage.tsx`, `pages/LeadDetailPage.tsx`, `components/*`, `hooks/*` |
| `src/views/DealsView.tsx` | `frontend/src/features/deals/pages/DealsPage.tsx`, `pages/DealDetailPage.tsx`, `components/*` |
| `src/views/ContactsCompaniesView.tsx` | `frontend/src/features/contacts/pages/*`, `frontend/src/features/contacts/components/*`, `frontend/src/features/companies/pages/*`, `frontend/src/features/companies/components/*` |
| `src/views/ActivitiesTasksView.tsx` | `frontend/src/features/activities/*`, `frontend/src/features/tasks/*`, `frontend/src/features/meetings/*` |
| `src/views/AdminViews.tsx` | `frontend/src/features/users-teams/pages/UsersTeamsPage.tsx`, `frontend/src/features/custom-fields/pages/CustomFieldsPage.tsx`, `frontend/src/features/settings/pages/AuditLogPage.tsx`, `frontend/src/features/settings/pages/TrashPage.tsx` |
| `src/views/SettingsPipelinesView.tsx` | `frontend/src/features/pipelines/pages/PipelinesPage.tsx`, `frontend/src/features/settings/pages/AutomationsPage.tsx`, `frontend/src/features/settings/pages/SettingsPage.tsx` |
| `src/views/AuthProfileViews.tsx` | `frontend/src/features/auth/pages/LoginPage.tsx`, `frontend/src/features/notifications/pages/NotificationsPage.tsx`, `frontend/src/features/profile/pages/ProfilePage.tsx` |
| `src/views/DashboardView.tsx` | `frontend/src/features/dashboard/pages/DashboardPage.tsx` |
| `src/views/MyDayView.tsx` | `frontend/src/features/dashboard/pages/MyDayPage.tsx` |
| `src/views/ReportsView.tsx` | `frontend/src/features/reports/pages/ReportsPage.tsx` |
| `src/views/ImportExportView.tsx` | `frontend/src/features/import-export/pages/ImportExportPage.tsx` |
| `src/views/LandingPageView.tsx` | `frontend/src/features/landing/pages/LandingPage.tsx` |

---

## 4. Quick Editing Guide for Common Tasks

- **Where to edit the Sidebar**:
  - Navigation links & badges: `frontend/src/config/navigation.ts`
  - Desktop sidebar layout, collapse/expand width (`72px`/`224px`), hover preview, and DB seed footer: `frontend/src/layouts/app-shell/DesktopSidebar.tsx`
  - Sidebar collapse state persistence (`salesdesk_v2_sidebar_collapsed`): `frontend/src/layouts/app-shell/hooks/useSidebarState.ts`
  - Mobile drawer & bottom navigation bar: `frontend/src/layouts/app-shell/MobileNavigation.tsx`

- **Where to edit the Lead Form**:
  - Add Lead modal form fields, +880 phone normalization, duplicate warning alert, and custom fields section: `frontend/src/features/leads/components/LeadForm.tsx`
  - Edit Lead modal on the Lead Detail screen: `frontend/src/features/leads/pages/LeadDetailPage.tsx`

- **Where to edit a Deal Card**:
  - Kanban board column headers and draggable deal cards (priority dot, BDT value, health badge, owner, expected close date, loss reason): `frontend/src/features/deals/components/DealKanbanBoard.tsx`

- **Where to edit a Dashboard Panel**:
  - KPI cards, Sales Funnel panel, Leads by Source donut panel, Target vs. Achieved card, Team Performance table, Today's Tasks panel, Recent Leads table, and Recent Activities feed: `frontend/src/features/dashboard/pages/DashboardPage.tsx`
