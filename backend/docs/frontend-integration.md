# SalesDesk CRM — Frontend-to-Backend Integration Mapping

## 1. Preserved Antigravity Frontend Design Guarantee

In accordance with Section 2 ("FRONTEND DESIGN IS LOCKED"), no visual components, SVG charts, CSS tokens, or layout structures were redesigned:
- `frontend/src/shared/charts/FunnelChartSVG.tsx` (tapered 4-stage SVG funnel) — **unchanged**.
- `frontend/src/shared/charts/LeadSourceDonutSVG.tsx` and `StageBarChartSVG.tsx` — **unchanged**.
- `frontend/src/shared/ui/DatePicker.tsx` (portal calendar popup & keyboard navigation) — **unchanged**.
- `frontend/src/layouts/app-shell/*` (collapsible sidebar, hover preview, mobile drawer/bottom nav, dark mode) — **unchanged**.

---

## 2. Mode Switching (`VITE_CRM_DATA_MODE=api|demo`)

- **`frontend/src/services/api/apiClient.ts`** centralizes `CRM_DATA_MODE` and `API_BASE_URL` (`http://localhost:4001/api/v1`).
- In **`api` mode**:
  - `CRMProvider` bootstraps the session from `GET /api/v1/auth/me` before rendering protected content and requires real authentication on `/login` (`POST /api/v1/auth/login`).
  - All mutations and reads synchronize with the Express/MySQL backend and enforce server-side RBAC, CSRF headers (`x-csrf-token`), optimistic concurrency (`version`), and redacted duplicate conflict responses.
  - Failed API requests surface errors via existing UI toast and form error states without silently falling back to sample data.
- In **`demo` mode**:
  - Preserves the interactive demonstration mode (`Mode: Design Board` / `Mode: Live Kanban` toggle and quick persona switcher) for offline UI review and existing unit test compatibility.

---

## 3. Replaced Simulation & Fallback Behaviors

| Frontend File / Component | Previous Prototype Behavior | New Integrated Behavior | Backend Endpoint(s) |
| :--- | :--- | :--- | :--- |
| `frontend/src/features/leads/pages/LeadDetailPage.tsx` | Used dangerous fallback `rawLeads.find(l => l.id === id) || rawLeads[0]` | Matches strictly by requested `id` within authorized scope (`visibleLeads.find(l => l.id === id)`); shows `<PermissionDenied />` or `Lead Not Found` when absent/unauthorized. | `GET /api/v1/leads/:id` |
| `frontend/src/features/deals/pages/DealDetailPage.tsx` | Used dangerous fallback `rawDeals.find(d => d.id === id) || rawDeals[0]` | Matches strictly by requested `id` within authorized scope (`visibleDeals.find(d => d.id === id)`); shows `<PermissionDenied />` or `Deal Not Found` when absent/unauthorized. | `GET /api/v1/deals/:id` |
| `frontend/src/features/companies/pages/CompanyDetailPage.tsx` | Used dangerous fallback `visibleCompanies.find(c => c.id === id) || visibleCompanies[0]` | Matches strictly by requested `id` within authorized scope (`visibleCompanies.find(c => c.id === id)`); shows `<PermissionDenied />` or `Company Not Found` when absent/unauthorized. | `GET /api/v1/companies/:id` |
| `frontend/src/state/crm/selectors/visibilitySelectors.ts` | Filtered activities by `allowedOwnerIds.includes(a.actorId) || a.actorId === 'system'` (leaking system events on other teams' records) | Filters activities strictly by whether the caller has permission to access the activity's **related parent record** (`lead`, `deal`, `contact`, `company`). | `GET /api/v1/activities` |
| `frontend/src/shared/ui/Feedback.tsx` (`DuplicateMatchAlert`) | Assumed full customer `name` and `company` were always disclosed on duplicate matches | Supports `match.redacted === true` so out-of-scope duplicate conflicts display only the existing `ownerName` without leaking hidden customer details. | `POST /api/v1/leads`, `POST /api/v1/leads/check-duplicate` |
| `frontend/src/features/auth/pages/LoginPage.tsx` | Matched email locally without verifying password hash | Submits email + password to `POST /api/v1/auth/login` in API mode (and uses demo credentials in demo mode). | `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me` |
| `frontend/src/features/leads/*` | Local array mutation for create, edit, qualify, unqualify, reassign, convert | Synchronizes with `/api/v1/leads/*` with +880 normalization, custom field validation, version checking, and atomic conversion. | `GET/POST /api/v1/leads`, `PATCH/DELETE /api/v1/leads/:id`, `POST /api/v1/leads/:id/reassign|qualify|unqualify|convert` |
| `frontend/src/features/contacts/*` & `companies/*` | In-memory contact merge and company delete without dependency checks | Transactional contact merge (`POST /api/v1/contacts/merge`) and dependency-checked company soft delete. | `GET/POST/PATCH/DELETE /api/v1/contacts`, `POST /api/v1/contacts/merge`, `GET/POST/PATCH/DELETE /api/v1/companies` |
| `frontend/src/features/deals/*` | Allowed non-admin reopening of Won/Lost deals via generic stage moves | Enforces mandatory `lossReason` on all paths into Lost stages and blocks non-admin reopening of closed Won/Lost deals (`403 FORBIDDEN`). | `GET/POST/PATCH/DELETE /api/v1/deals`, `POST /api/v1/deals/:id/stage|won|lost` |
| `frontend/src/features/tasks/*`, `meetings/*`, `MyDayPage.tsx` | Client-only task list without background reminders | Schedules tasks in `Asia/Dhaka` time (`due_at` UTC), derives overdue status from `due_at < serverNow`, and dispatches 30-minute email + in-app reminders via outbox worker. | `GET/POST/PATCH/DELETE /api/v1/tasks`, `GET/POST /api/v1/meetings`, `GET /api/v1/my-day` |
| `frontend/src/shared/ui/AttachmentManager.tsx` | Stored only `{ fileName, fileSize, fileType }` metadata in React state | Uploads real file bytes (multipart/base64 up to 10 MB) validated by magic signature and serves authenticated downloads via `/api/v1/attachments/:id/download`. | `GET/POST /api/v1/attachments`, `GET /api/v1/attachments/:id/download`, `DELETE /api/v1/attachments/:id` |
| `frontend/src/features/import-export/pages/ImportExportPage.tsx` | Used `setTimeout(..., 800)` and inserted a fake lead (`Ziaur Rahman (Imported)`) | Parses real uploaded `.csv`, `.xlsx`, and `.xls` files (up to 10,000 rows), executes per-row duplicate policies (`skip`, `update`, `create_anyway`), and generates downloadable failed-row CSVs. | `POST /api/v1/imports/preview`, `POST/GET /api/v1/imports`, `GET /api/v1/imports/:id/failed-csv`, `POST /api/v1/exports` |
| `frontend/src/features/reports/pages/ReportsPage.tsx` | Rendered static sample arrays (`stageBars`, `sourceSegments`, hardcoded table rows) | Computes all 7 reports and historical monthly sales targets (`UNIQUE(userId, month)`) from live role-scoped data. | `GET /api/v1/dashboard`, `GET /api/v1/reports/:reportType`, `GET/PUT /api/v1/targets` |
| `frontend/src/features/settings/pages/AuditLogPage.tsx` & `TrashPage.tsx` | Editable in-memory arrays with static `daysRemaining: 28` | Admin-only immutable `audit_logs` and dynamically calculated 30-day `trash` restore/purge window. | `GET /api/v1/audit`, `GET /api/v1/trash`, `POST /api/v1/trash/:entityType/:id/restore`, `DELETE /api/v1/trash/:entityType/:id` |
