# SalesDesk CRM V2 — Implementation Tracker, Risk Register & Roadmap

Use [TEST_AND_PERFORMANCE_REPORT.md](TEST_AND_PERFORMANCE_REPORT.md) for verification evidence, [FEATURES_AND_WORKFLOWS.md](FEATURES_AND_WORKFLOWS.md) for full capabilities, [ARCHITECTURE_AND_API.md](ARCHITECTURE_AND_API.md) for API specs, and [MYSQL_SCHEMA_AND_ERD.md](MYSQL_SCHEMA_AND_ERD.md) for database details.

---

## 1. Implementation Slice Status

| Priority | Slice | Status | Verified Evidence & Remaining Scope |
|---|---|---|---|
| P0 SEC-01/02 | Secret & private artifact hygiene | **PASS** *(Standalone)* / **OWNER ACTION** *(Git History)* | Standalone export verified with `0` `.env`, `.git`, `.local`, `storage`, `.review`, or old uploads. Owner must rotate/revoke any historical credentials in the original git repo. |
| P0 SEC-03 | Browser sessions & CSRF | **PASS** | MySQL `user_sessions`, HttpOnly cookies, atomic password/CSRF rotation, revocation, expiry, and `0` dev-preview strings in production `dist/`. |
| P0 SEC-04 | Authorization after ownership changes | **PASS / PARTIAL** | Reassignment revokes linked tasks, meetings, lookup, search, notifications, and CSV. Executive `403` smoke passed on admin routes. Expand concurrent attachment/restore ownership-change regressions. |
| P0 SEC-05/INF-01..03 | Fixtures, build, runtime & CI | **PASS / PARTIAL** | Disposable MySQL 8 fixtures (`test`, `perf`, `preview`, `smoke`, `restore`), API/worker builds, and standalone production smoke pass. Hosted GitHub Actions CI passes on `master`. The Docker Compose stack remains unverified. |
| P0 | Close/reopen & identity integrity | **PASS / PARTIAL** | Atomic lead conversion + retry, unknown vs. zero (`0002`), booked BDT close, mandatory loss reason, Admin reopen (`reopenReason` + preserved prior-close audit), and transactional contact merge verified. Automated won-handoff checklist remains open. |
| P0 | Worker recovery & live mail | **PARTIAL** | SQL advisory lock, 30-min reminders, `schedule_version` cancellation, and capture-only mail verified. Rehearse worker crash between SMTP delivery and DB confirmation before enabling live SMTP. |
| P1 | Live Leads | **PASS** | Search, filters, sorting, pagination, explicit bulk reassignment, atomic conversion, scoped CSV export, live file attachments, and timeline connected. A saved view for the current browser tab is available. Lasting saved views and the preview drawer remain backlog. |
| P1 | Core Sales (Deals, Contacts, Companies) | **PASS** | Company & contact CRUD, Company Org Chart, Contact Merge, Live Attachments, Deals **Kanban Board + List View**, Pipeline Summary, Deal Edit, **BDT Quotation Builder** (sync + CSV attach), and stage/close/reopen all live. |
| P1 | Sales Operations & Reporting | **PASS** | My Day, Tasks, **Interactive Weekly Meetings Calendar Grid** + polished Schedule/Outcome modals, Scoped Activity Feed, SVG Dashboard charts (`FunnelChartSVG`, `LeadSourceDonutSVG`), and **7 live `/api/v1/reports` slices** (`StageBarChartSVG`, Rep/Team/Lost/Activity) connected. |
| P1 | Live Administration & Import | **PASS** | CSV/XLSX Import wizard, Notifications, Profile, **Users/Teams/Targets** (with atomic deactivation), **Pipelines & Stage Editor**, **Custom Fields**, **Automations**, **Admin-only Audit Log**, **Admin-only 30-Day Trash & Restore**, and **Settings** all live with role guards. |
| P1 INF-04 | Dependency audit | **OPEN** *(Frontend)* / **PASS** *(Server)* | Server audit reports `0` vulnerabilities. Frontend has 2 moderate `react-router` advisories pending dedicated major Router upgrade. |
| P1 | 100k-Lead API performance | **PASS** *(List)* / **OPEN** *(Search)* | Scoped lead list passed (`23.2 ms` p50 / `48.0 ms` p95 ≤ `300 ms`). Multi-field global search (`955.4 ms` p95) needs optimization to reach `≤ 500 ms`. |
| P1 | Accessibility & Theme | **PASS / PARTIAL** | Class-based `darkMode: 'class'`, styled `.live-modal` portaled dialogs, native `<dialog>` focus containment, mobile bottom bar, and 0 axe violations on 14 desktop scans. Manual `200%` zoom & screen-reader sweep remain open. |
| P2 | Commercial enhancements | **BACKLOG** | Branding customization, Bengali UI localization, Lead Preview Drawer, and frozen forecast accuracy history. |

---

## 2. Open Risk Register & Mitigation Plan

| Risk ID | Severity | Description | Mitigation / Next Action |
|---|---|---|---|
| **R-01** | High | Historical git blobs in original repo may hold old dev credentials. | Rotate/revoke any exposed credentials; this repository is public, so treat any real credential ever committed as exposed. |
| **R-02** | Medium | Multi-field global search exceeds `500 ms` p95 at 100k+ leads (`~955 ms`). | Profile `EXPLAIN` across `leads`, `contacts`, `companies`, `deals`; leverage `FULLTEXT` (`ft_leads_search`) + selective owner-scoped union queries and re-benchmark on the 100k fixture. |
| **R-03** | Medium | Worker crash between external SMTP delivery and DB state update is unrehearsed. | Keep `MAIL_CAPTURE_ONLY=true` until crash-boundary rehearsal confirms idempotent delivery state handling. |
| **R-04** | Low-Med | Two moderate `react-router` / `react-router-dom` advisories on frontend. | SSR path is unused in this client SPA; schedule dedicated React Router major upgrade + route regression batch. |
| **R-05** | Low | The Docker Compose stack has not been run in the target environment. Hosted CI passes. | Run `docker compose up --build` on the target Docker host prior to go-live. |

---

## 3. Recommended Post-V2 Roadmap

1. **Pre-Production Hardening Sprint:** Optimize 100k global search (`≤ 500 ms` p95), rehearse SMTP worker crash recovery, run the Docker Compose smoke, and upgrade `react-router-dom`.
2. **Commercial UX Polish Sprint:** Add automatic Won-Handoff task checklist, Lead Preview Drawer, and saved views that persist between sessions. The notification bell, unread badge, and toast are already delivered.
3. **Enterprise Scale & Localization Sprint:** Add Bengali (`bn-BD`) label toggle, manual `200%` zoom & screen-reader certification, frozen monthly forecast snapshots, and SLA response-time tracking.
