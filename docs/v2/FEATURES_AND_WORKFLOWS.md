# SalesDesk CRM V2 — Complete Features, State Diagrams & User Workflows

---

## 1. Core Lifecycle Diagrams

### Lead-to-Cash Commercial Flow

```mermaid
flowchart LR
  Capture["Lead Capture\n(Manual / Website / CSV Import)"] --> Dedup["Global Identity Check\n(+880 Phone & Email Registry)"]
  Dedup --> New["Lead: New"]
  New --> Contacted["Lead: Contacted\n(Calls, Meetings, Tasks)"]
  Contacted --> Qualified["Lead: Qualified"]
  Contacted --> Unqualified["Lead: Unqualified\n(Reason Recorded)"]
  Qualified --> Convert["Atomic Conversion\n(1 Transaction, Idempotent)"]
  Convert --> Company["Company Account\n(+ Org Chart & Files)"]
  Convert --> Contact["Contact Record\n(+ Merge Support)"]
  Convert --> Deal["Deal Opportunity\n(Kanban + Quotation Builder)"]
  Deal --> Won["Closed Won\n(Final Booked BDT)"]
  Deal --> Lost["Closed Lost\n(Mandatory Loss Reason)"]
  Won -. "Admin Only + reopenReason\n(Preserves Prior Close Audit)" .-> Deal
  Lost -. "Admin Only + reopenReason\n(Preserves Prior Close Audit)" .-> Deal
```

### Bulk CSV / XLSX Import Flow

```mermaid
flowchart LR
  Upload["1. Upload CSV/XLSX\n(POST /imports/preview)"] --> Preview["2. Auto-Map Columns\n& Sample 5 Rows"]
  Preview --> Policy["3. Choose Duplicate Policy\n(skip / update / create_anyway)"]
  Policy --> Confirm["4. Queue Import Job\n(POST /imports)"]
  Confirm --> Process["5. Per-Row Bounded TX\n(Bad Rows Never Roll Back Good Rows)"]
  Process --> Results["6. Job Summary\n(Imported / Updated / Skipped / Failed)"]
  Results --> FailedCSV["7. Download Failed Rows CSV\n(GET /imports/:id/failed-csv)"]
```

---

## 2. Complete Live Feature Catalog (All 22 Modules)

### A. Daily Workspace
1. **Sales Overview (`/dashboard` — `LiveOverview.tsx`):**
   - Reporting period switcher (`This month`, `Last month`, `This quarter`) anchored to `Asia/Dhaka`.
   - 4 KPI cards: New Leads, Booked Won Value (exact `৳` BDT), Open Pipeline Value (with separate unvalued deal count), and Overdue Tasks.
   - Interactive **Open Pipeline Funnel (`FunnelChartSVG`)**, **Lead Sources Donut (`LeadSourceDonutSVG`)**, Follow-ups & Target Attainment panel, and Recent Leads list.
2. **My Day (`/my-day` — `LiveDay.tsx`):**
   - Personal agenda anchored to Bangladesh midnight (`Asia/Dhaka`), listing overdue unfinished tasks, today's tasks (with 1-click complete/reopen), and scheduled meetings.
3. **Tasks (`/tasks` — `LiveTasks.tsx`):**
   - Scoped task list with create, edit, reschedule, complete, reopen, and delete actions; links optionally to Leads, Deals, Contacts, or Companies.
   - Automatic 30-minute reminder delivery via background worker (`task_reminder_deliveries`), with stale-reminder invalidation on reschedule (`schedule_version`).
4. **Meetings & Interactive Calendar (`/meetings` — `LiveMeetings.tsx` + `WeeklyCalendarGrid.tsx`):**
   - Switchable **Weekly Time-Slot Calendar Grid** (`09:00 AM`–`04:00 PM` `Asia/Dhaka`) and **Agenda List** with week navigation (`Previous week`, `This week`, `Next week`).
   - Click any empty time slot to open the **Schedule Client Meeting** modal pre-filled with that date and time, featuring 1-click duration presets (`30m`, `45m`, `1 hr`, `1.5 hr`), auto-adjusting end time, end-after-start validation, and quick location chips (`Google Meet`, `Zoom Call`, `Client Office, Gulshan 2`, `SalesDesk HQ, Banani`).
   - Click any booked meeting card to view details and record an idempotent **Meeting Outcome**.
5. **Scoped Activity Feed (`/activities` — `LiveActivities.tsx` + `LiveTimeline.tsx`):**
   - Filterable activity timeline (`call`, `meeting`, `email`, `note`, `status_change`, `deal_stage`, `conversion`) with pagination, deep links to parent records, call outcome enforcement, and authorized `@mention` notifications.
6. **Notifications (`/notifications` — `LiveNotifications.tsx`):**
   - Scoped in-app notification inbox (assignments, `@mentions`, 30-min reminders, system events) with individual read and mark-all-read controls.
7. **Global Command Search (`Ctrl/Cmd + K` — `CommandSearch.tsx`):**
   - Keyboard-accessible native `<dialog>` search palette querying `/api/v1/search` strictly within the caller's role/team scope across Leads, Contacts, Companies, and Deals.

### B. Core CRM & Commercial Pipeline
8. **Leads Directory & Detail (`/leads`, `/leads/:id` — `LiveLeads.tsx`):**
   - Server-side search, multi-filter (status, source, owner, date preset), sorting, URL-persisted pagination, and explicit page selection.
   - Bangladesh `+880` phone normalization, email normalization, cross-entity duplicate check (`identity_registry`), optimistic-lock editing (`version`), atomic single/bulk reassignment, scoped CSV export, file attachments, timeline, and **Atomic Lead Conversion**.
9. **Contacts & Duplicate Merge (`/contacts`, `/contacts/:id` — `Directory.tsx` + `ContactMergeModal.tsx`):**
   - Scoped contact CRUD, linked company navigation, activity timeline, and **Transactional Contact Merge** (`POST /contacts/merge`) locking both contacts, verifying scope on both, and preserving combined tags, history, and deal references.
10. **Companies & Account 360° Org Chart (`/companies`, `/companies/:id` — `Directory.tsx` + `CompanyOrgChart.tsx`):**
    - Scoped company CRUD, related contacts/deals drill-downs, quick "Add Contact", visual **Buying Committee Stakeholder Org Chart** (Decision Maker / Champion / Evaluator badges), file attachments, and company timeline.
11. **Deals Pipeline — Kanban & List (`/deals`, `/deals/:id` — `LiveDeals.tsx`):**
    - Multi-pipeline switcher, live **Pipeline Summary Bar (`DealPipelineSummary`)** (Total Pipeline Value, Probability-Weighted Forecast, Closed Won Revenue, Average Deal Size).
    - Switchable **Drag-and-Drop Kanban Board (`DealKanbanBoard`)** (with per-column quick `+` deal creation) and **Paginated List View**.
    - Optimistic-lock **Edit Deal** modal (`PATCH /deals/:id`), keyboard/touch stage selector, mandatory final BDT value on **Won**, mandatory loss reason on **Lost**, **Admin-only Reopen** requiring `reopenReason` while preserving prior close audit, and full **Stage History**.
12. **Interactive BDT Quotation Builder (inside `/deals/:id` — `DealQuotationBuilder.tsx`):**
    - Multi-line CPQ table (description, quantity/seats, unit price in BDT), live subtotal, corporate discount %, software VAT %, grand total, formal print preview modal, and **Sync Total to Deal** (updates deal value via `PATCH /deals/:id` + uploads a real `.csv` quotation sheet to `/api/v1/attachments`).
13. **Live File Attachments (on Leads, Companies & Deals — `LiveAttachments.tsx`):**
    - Real multipart file upload (`PDF`, `XLSX`, `XLS`, `DOCX`, `PNG`, `JPG`, `CSV`, max 10 MB), authenticated download (`/attachments/:id/download`), and delete, protected by magic-byte validation and parent-record authorization.
14. **Sales Reports & Analytics (`/reports` — `LiveOverview.tsx`):**
    - Powered by `/api/v1/reports` (7 scoped reports) and `/api/v1/dashboard`: Pipeline Stages Bar Chart (`StageBarChartSVG`), Lead Sources Donut (`LeadSourceDonutSVG`), Lead Conversion Rate, Sales by Representative table, Sales by Team table, Lost Deal Reasons breakdown, and Activity Summary.
15. **Bulk CSV / XLSX Import (`/import` — `LiveImport.tsx`):**
    - Upload `.csv`/`.xlsx`/`.xls`, preview suggested column mappings and 5 sample rows, select duplicate policy (`skip`, `update`, `create_anyway`), track per-row counts, and download failed-row error CSVs.

### C. Administration, Governance & Personalization
16. **Users, Teams & Monthly Targets (`/users` — `LiveUsersTeams.tsx`):**
    - Scoped Users table, Teams overview cards, and Monthly BDT Targets (`YYYY-MM`) with attainment %.
    - Admin user creation (bcrypt password, role, team, initial target), account editing, **Atomic User Deactivation** (mandatory active replacement owner to inherit all open leads/deals/tasks/meetings + session revocation + reminder cancellation), Team creation, and Admin/Manager monthly target updates.
17. **Sales Pipelines (`/pipelines` — `LivePipelines.tsx`):**
    - View pipelines and stages; Admins create pipelines and edit stage names, colors, win probabilities, ordering (`ArrowUp`/`ArrowDown`), additions, and removals with safe `migrateToStageId` deal migration.
18. **Custom Fields (`/custom-fields` — `LiveCustomFields.tsx`):**
    - Module-tabbed (`all`, `lead`, `contact`, `company`, `deal`) schema manager; Admins create typed fields (`text`, `number`, `date`, `dropdown` with options, `checkbox`, required flag) and archive definitions without destroying historical values.
19. **Workflow Automations (`/automations` — `LiveAdminHub.tsx`):**
    - View configured rules; Admins create structured `WHEN / IF / THEN` rules and toggle active/disabled status (audited).
20. **Immutable Audit Log (`/audit` — Admin Only):**
    - Searchable, action-filterable, paginated append-only log showing Dhaka timestamp, actor, action, entity, and field-level `oldValue → newValue`.
21. **30-Day Trash & Restore (`/trash` — Admin Only):**
    - Unified soft-delete bin across Leads, Contacts, Companies, and Deals with countdown days remaining, 1-click restore, and confirmed permanent purge.
22. **Workspace Settings (`/settings`), Profile (`/profile`) & Dual Theme:**
    - Live workspace policy display (`BDT`, `Asia/Dhaka`, `+880`, 30-min reminders, 10 MB uploads, 30-day trash), profile editing, atomic password rotation, and class-based Light/Dark mode toggle.

---

## 3. End-to-End User Workflows & Key Use Cases

### Use Case 1 — Sales Executive: Full Lead-to-Cash Journey
1. Sign in → open **My Day** (`/my-day`) to clear overdue tasks and review today's meetings.
2. Create a new lead in **Leads** (`/leads/new`) or pick up a newly assigned website/imported lead.
3. Log discovery calls and notes on the lead detail timeline (using `@manager` if help is needed).
4. Open **Meetings** (`/meetings`), click an empty time slot on the Weekly Calendar Grid, book a demo (`1 hr`, `Google Meet`), and later click the meeting block to record the client outcome.
5. Qualify the lead and click **Confirm conversion** (checking *Create an opportunity*) → system atomically creates Company + Contact + Deal.
6. Open **Deals** (`/deals`) in Kanban view → drag the deal to *Proposal Sent* → open the deal → switch to the **Quotation** tab → configure seats, implementation fee, discount %, and VAT % → click **Sync Total to Deal** (updates deal value and attaches the `.csv` quote).
7. Upload signed PO/SLA in **Files & history** → drag or move the deal to **Won** and enter the final booked BDT value.

### Use Case 2 — Sales Manager: Team Pipeline & Quota Governance
1. Open **Overview** (`/dashboard`) and **Reports** (`/reports`) → inspect team-scoped funnel, conversion rate, rep leaderboard, and lost deal reasons.
2. Open **Leads** (`/leads`), filter by rep or status, select overloaded leads, and execute atomic bulk reassignment to an available active teammate.
3. Open **Users & Teams → Monthly targets** (`/users`), choose the target month (`YYYY-MM`), and set monthly BDT quotas for each team member.
4. Open **Activities** (`/activities`) to audit team call/meeting engagement and inspect **Companies** Org Charts for key accounts.

### Use Case 3 — Administrator: Workspace Setup, Offboarding & Recovery
1. Configure teams in `/users`, tailor pipeline stages & probabilities in `/pipelines`, add Bangladesh business custom fields in `/custom-fields`, and manage rules in `/automations`.
2. **Bulk Onboard Leads:** Upload `demo_leads_import.csv` in `/import`, review suggested mappings, select `skip` or `update`, confirm import, and download any failed rows for correction.
3. **Staff Offboarding:** In `/users`, click **Deactivate** on a departing user and select an active replacement owner → API atomically transfers all open leads, deals, tasks, and meetings, revokes active sessions, and cancels pending reminders.
4. **Deal Exception & Governance:** Reopen a closed Won/Lost deal on `/deals/:id` with an explicit `reopenReason` → verify prior close history is preserved in **Audit Log** (`/audit`), and recover any accidentally deleted record within 30 days from **Trash** (`/trash`).
