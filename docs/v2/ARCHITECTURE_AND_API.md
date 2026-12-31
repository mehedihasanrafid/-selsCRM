# SalesDesk CRM V2 — Complete Architecture, Environment & REST API Reference

---

## 1. System Architecture

SalesDesk CRM V2 is a **modular monolith** built around a strict separation between the client SPA (`frontend/src/app/live`), the Express 5 REST API (`backend/dist/server.js`), the MySQL 8 InnoDB database (`33 domain tables + _schema_migrations`), and a standalone SQL outbox worker (`backend/dist/worker.js`).

![SalesDesk CRM V2 — System Architecture](diagrams/system-architecture.jpg)

### Authentication, Session & CSRF Lifecycle

![Authentication, Session & CSRF Lifecycle](diagrams/auth-csrf-lifecycle.jpg)

### Core Frontend Architecture (`frontend/src/app/live` & `frontend/src/services/api`)
- **Build-Time Mode Split (`frontend/src/app/App.tsx`):** `VITE_CRM_DATA_MODE=api` (default) lazily mounts `LiveApp.tsx` and completely tree-shakes `DemoApp.tsx`, mock seeds, and browser-only mutation handlers out of the live production bundle.
- **Typed HTTP Client (`frontend/src/services/api/apiClient.ts`):**
  - Validates `API_BASE_URL` (requires `https:` in production; allows `http:` only on `localhost`, `127.0.0.1`, `[::1]`) and blocks path traversal or protocol-relative paths (`/^\/(?!\/)/`).
  - Automatically attaches `credentials: 'include'`, `cache: 'no-store'`, `redirect: 'error'`, `X-Request-Id: crypto.randomUUID()`, and `x-csrf-token` on `POST`/`PUT`/`PATCH`/`DELETE`.
  - Dispatches `window.dispatchEvent(new Event('salesdesk-session-expired'))` on `401` (except `/auth/login`), returning the user cleanly to sign-in.
- **Shared Resource Hook (`frontend/src/app/live/resource.tsx`):** `useResource<T>(path, revision)` manages `AbortController` cancellation on navigation/refetch, race-safe keyed state, and human-readable mapping of `403`, `404`, `VERSION_CONFLICT`, and field validation errors.

---

## 2. Frontend Route Map (`frontend/src/app/live/LiveApp.tsx` — 19 Workspaces)

| Sidebar Group | Route | Lazy Module | Primary APIs Used |
|---|---|---|---|
| Public | `/`, `/landing`, `/login` | `LiveApp` | `GET /auth/me`, `POST /auth/login` |
| Workspace | `/dashboard` | `LiveOverview` | `GET /dashboard?period=...` |
| Workspace | `/my-day` | `LiveDay` | `GET /my-day`, `POST /tasks/:id/toggle` |
| Workspace | `/tasks` | `LiveTasks` | `GET/POST /tasks`, `PATCH/DELETE /tasks/:id`, `POST /tasks/:id/toggle` |
| Workspace | `/meetings` | `LiveMeetings` + `WeeklyCalendarGrid` | `GET/POST /meetings`, `POST /meetings/:id/outcome` |
| Workspace | `/activities` | `LiveActivities` | `GET /activities` |
| Workspace | `/notifications` | `LiveNotifications` | `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all` |
| CRM | `/leads/*` | `LiveLeads` + `LiveAttachments` + `LiveTimeline` | `/leads/*`, `/attachments/*`, `/activities`, `/exports` |
| CRM | `/contacts/*` | `Directory` + `CustomerEditor` + `ContactMergeModal` | `/contacts/*`, `POST /contacts/merge`, `/activities` |
| CRM | `/companies/*` | `Directory` + `CustomerEditor` + `CompanyOrgChart` + `LiveAttachments` | `/companies/*`, `/contacts?companyId=...`, `/deals?companyId=...`, `/attachments/*` |
| CRM | `/deals/*` | `LiveDeals` + `DealKanbanBoard` + `DealPipelineSummary` + `DealQuotationBuilder` + `LiveAttachments` | `/deals/*`, `/pipelines`, `/attachments/*`, `/activities` |
| CRM | `/reports` | `LiveOverview (report)` | `GET /reports`, `GET /dashboard?period=...` |
| CRM | `/import` | `LiveImport` | `POST /imports/preview`, `GET/POST /imports`, `GET /imports/:id/failed-csv` |
| Administration | `/users` | `LiveUsersTeams` | `/users/*`, `/teams/*`, `/targets/*` |
| Administration | `/pipelines` | `LivePipelines` | `GET/POST /pipelines`, `PUT /pipelines/:id/stages` |
| Administration | `/custom-fields` | `LiveCustomFields` | `GET/POST/DELETE /custom-fields` |
| Administration | `/automations` | `LiveAutomations` | `GET/POST /automations`, `PATCH /automations/:id/toggle` |
| Administration | `/audit` *(Admin)* | `LiveAuditLog` | `GET /audit` |
| Administration | `/trash` *(Admin)* | `LiveTrash` | `GET /trash`, `POST /trash/:entityType/:id/restore`, `DELETE /trash/:entityType/:id` |
| Administration | `/settings`, `/profile` | `LiveSettings`, `LiveProfile` | `GET /settings`, `PATCH /profile`, `POST /auth/change-password` |

---

## 3. Environment Configuration

### Frontend Build & Dev Variables
| Variable | Default | Purpose |
|---|---|---|
| `VITE_CRM_DATA_MODE` | `api` | `api` builds Live MySQL workspace; `demo` builds browser-only fictional demo. |
| `VITE_API_BASE_URL` | `/api/v1` | Base URL for API calls (same-origin `/api/v1` in production; `http://127.0.0.1:4001/api/v1` in local dev). |
| `VITE_PREVIEW_EMAIL` | *(unset)* | **Dev-only (`import.meta.env.DEV`):** optional email populated by the local preview quick-fill button. Stripped from production builds. |
| `VITE_PREVIEW_PASSWORD` | *(unset)* | **Dev-only (`import.meta.env.DEV`):** optional throwaway fixture password for local preview quick-fill. Stripped from production builds. |

### Backend Runtime Variables (`backend/src/config/env.ts`)
| Variable | Type / Default | Notes |
|---|---|---|
| `NODE_ENV` | `development` \| `test` \| `production` (`development`) | Enables strict production guards when set to `production`. |
| `PORT` | `number` (`4001`) | HTTP listening port for Express API. |
| `BIND_HOST` | `string` (`127.0.0.1` in preview) | Optional host bind address. |
| `APP_ORIGIN` | `string` (`http://localhost:5173`) | Allowed browser CORS origin. **Production requires `https://`.** |
| `TIMEZONE` | `string` (`Asia/Dhaka`) | Canonical business timezone for date windows and schedules. |
| `CURRENCY` | `string` (`BDT`) | Reporting currency. |
| `DB_SOCKET` | `string` *(optional)* | Unix domain socket path (used by disposable local MySQL fixtures). |
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3307` | TCP MySQL host and port when `DB_SOCKET` is unset. |
| `DB_NAME` | `salesdesk_crm` | Target MySQL database name (**required explicitly in production**). |
| `DB_USER` / `DB_PASSWORD` | `root` / `""` | MySQL credentials (**production rejects `root` or empty password**). |
| `SESSION_COOKIE_NAME` | `salesdesk_sid` | Name of the HttpOnly session cookie. |
| `SESSION_TTL_HOURS` | `24` | Session lifetime in hours. |
| `CSRF_HEADER_NAME` | `x-csrf-token` | Header validated on state-changing browser requests. |
| `STORAGE_DRIVER` | `local` \| `s3` (`local`) | Attachment and import/export artifact storage driver. |
| `STORAGE_LOCAL_DIR` | `./storage/uploads` | Private directory for stored files. |
| `MAX_UPLOAD_BYTES` | `10485760` (`10 MB`) | Maximum allowed attachment size. |
| `MAIL_CAPTURE_ONLY` | `true` \| `false` (`false`) | When `true`, captures emails into `captured_emails` instead of calling SMTP. |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_FROM` | `127.0.0.1` / `1025` / `SalesDesk CRM <no-reply@salesdesk.local>` | SMTP relay settings for live email delivery. |
| `WEBSITE_LEAD_WEBHOOK_SECRET` | *(optional)* | Optional shared HMAC/secret for public website lead capture. |
| `WEBSITE_LEAD_DEFAULT_TEAM_ID` | `team-alpha` | Default team for round-robin website lead assignment. |
| `LOAD_LOCAL_ENV` | *(unset)* | Only loads `backend/.env` when `NODE_ENV=development` AND `LOAD_LOCAL_ENV=true`. |

---

## 4. Standard Response Envelopes & Error Catalog (`backend/src/core/errors.ts`)

### Success Envelope
```json
{
  "data": { "...": "..." },
  "meta": { "requestId": "req-uuid" }
}
```

### Paginated List Envelope
```json
{
  "data": [ "..." ],
  "meta": { "page": 1, "pageSize": 25, "total": 268, "totalPages": 11, "requestId": "req-uuid" }
}
```

### Structured Error Envelope & All 19 Error Codes
```json
{
  "error": {
    "code": "VERSION_CONFLICT",
    "message": "This record changed. Reload before saving.",
    "fieldErrors": {},
    "details": { "currentVersion": 3 },
    "requestId": "req-uuid"
  }
}
```

| HTTP Status | Error Code(s) | Meaning |
|---|---|---|
| `400` | `BAD_REQUEST` | Malformed request syntax or missing multipart upload payload. |
| `401` | `UNAUTHENTICATED` | Missing, expired, revoked session or deactivated user session. |
| `403` | `FORBIDDEN`, `ACCOUNT_DEACTIVATED`, `CSRF_INVALID` | Role lacks permission, account deactivated at login, or invalid CSRF token. |
| `404` | `NOT_FOUND` | Record does not exist OR exists outside caller's permission scope (non-disclosing). |
| `409` | `VERSION_CONFLICT`, `DUPLICATE_IDENTITY`, `AMBIGUOUS_IDENTITY`, `DUPLICATE_POLICY_CONFLICT`, `STAGE_IN_USE`, `DEPENDENCY_CONFLICT`, `IDEMPOTENCY_CONFLICT` | Optimistic lock mismatch, phone/email duplicate, in-use stage deletion without `migrateToStageId`, linked company delete block, or conflicting idempotency payload. |
| `410` / `422` | `RESTORE_WINDOW_EXPIRED` | Soft-deleted item is past the 30-day restore window. |
| `413` | `PAYLOAD_TOO_LARGE` | File exceeds `MAX_UPLOAD_BYTES` (10 MB). |
| `422` | `VALIDATION_ERROR`, `UNSUPPORTED_FILE_TYPE` | Field validation error (with `fieldErrors`) or disallowed/spoofed file extension/magic bytes. |
| `429` | `RATE_LIMITED` | Too many requests on rate-limited endpoints (auth, uploads, public web capture). |
| `500` | `INTERNAL_ERROR` | Unhandled server exception (logged with `requestId` via Pino). |

---

## 5. Complete REST API Surface (`/api/v1` — 97 Operations)

Full OpenAPI 3.1 document: [`backend/docs/api.openapi.yaml`](../../backend/docs/api.openapi.yaml).

### System & Health (`app.ts`)
- `GET /health/live` — Liveness probe (no DB hit).
- `GET /health/ready` — Readiness probe (`SELECT 1` against MySQL, returns `serverNow` and `timezone`).
- `GET /openapi.yaml` — Serves the OpenAPI specification.

### Auth & Profile (`modules/auth/authRoutes.ts`)
- `POST /auth/login` — Body: `{ email, password }`. Sets HttpOnly `salesdesk_sid`, returns `{ user, csrfToken }`.
- `POST /auth/logout` — Revokes current session in `user_sessions` and clears cookie.
- `GET /auth/me` — Returns live `{ user, csrfToken }` for active session.
- `POST /auth/change-password` — Body: `{ currentPassword, newPassword }`. Atomically rotates password hash, revokes prior sessions, creates new session + CSRF, audits event.
- `PATCH /profile` — Updates own `name`, `phone`, `designation`.

### Users, Teams & Targets (`modules/users/usersTeamsRoutes.ts`)
- `GET /lookups/assignees` — Active assignable users within caller's scope.
- `GET /users?month=YYYY-MM` — Scoped users with target & won achieved totals for the month.
- `POST /users` *(Admin)* — Body: `{ name, email, password, role, teamId, phone?, designation?, targetThisMonth? }`.
- `PATCH /users/:id` — Admin edits account/role/team/target (`version`); Manager may update own team's target; self may update basic profile.
- `POST /users/:id/deactivate` *(Admin)* — Body: `{ reassignToUserId }`. Atomically reassigns open leads/deals/tasks/meetings, revokes sessions, cancels pending reminders.
- `GET /teams` — Scoped team summaries with member count, target, won achieved, new leads, won deals.
- `POST /teams` *(Admin)* — Body: `{ name, managerId? }`.
- `PATCH /teams/:id` *(Admin)* — Body: `{ name?, managerId? }`.
- `GET /targets?month=YYYY-MM` — Scoped monthly targets & achievement % for non-admin sales users.
- `PUT /targets/:userId/:month` *(Admin / Team Manager)* — Body: `{ targetAmountBdt }`.

### Leads (`modules/leads/leadsRoutes.ts`)
- `GET /leads` — Query: `page`, `pageSize`, `search`, `status`, `source`, `ownerId`, `datePreset`, `dateFrom`, `dateTo`, `sortBy`, `sortDir`, `cf_<key>`.
- `POST /leads` — Validates `+880` phone, email, required custom fields, checks `identity_registry` with locks.
- `POST /leads/check-duplicate` — Checks phone/email collision (redacts out-of-scope match details).
- `GET /leads/:id`, `PATCH /leads/:id` (requires `version`), `DELETE /leads/:id` (soft delete).
- `POST /leads/:id/qualify`, `POST /leads/:id/unqualify` (requires reason).
- `POST /leads/:id/reassign` & `POST /leads/bulk-reassign` (explicit `{ items: [{ id, version }], ownerId }` atomic validation).
- `POST /leads/:id/convert` — Atomic, idempotent conversion into Contact + Company + optional Deal (`{ createDeal, dealTitle?, value?, expectedClose?, pipelineId? }`).

### Contacts & Companies (`modules/contacts/contactsCompaniesRoutes.ts`)
- `GET /contacts`, `POST /contacts`, `GET /contacts/:id`, `PATCH /contacts/:id` (`version`), `DELETE /contacts/:id`.
- `POST /contacts/merge` — Body: `{ primaryId, secondaryId, survivingData, primaryVersion?, secondaryVersion? }`. Locks both rows, authorizes both owners, combines tags/activities/deals.
- `GET /companies`, `POST /companies`, `GET /companies/:id` (includes scoped `contactsCount` & `dealsCount`), `PATCH /companies/:id` (`version`), `DELETE /companies/:id` (checks dependencies).

### Pipelines & Deals (`modules/deals/pipelinesDealsRoutes.ts`)
- `GET /pipelines` — Lists active pipelines with ordered stages.
- `POST /pipelines` *(Admin)* — Creates pipeline with default or custom stages (`≥ 2` stages).
- `PUT /pipelines/:id/stages` *(Admin)* — Reorders/updates/adds/removes stages; requires `migrateToStageId` if removing a stage with active deals.
- `DELETE /pipelines/:pipelineId/stages/:stageId` *(Admin)* — Deletes unused or migrated stage.
- `GET /deals` — Query: `page`, `pageSize`, `search`, `pipelineId`, `stageId`, `companyId`, `ownerId`. Returns `extraMeta.stageSummaries`.
- `POST /deals` — Creates opportunity (`value` & `expectedClose` optional per `0002`; Won stage requires booked value; Lost requires `lossReason`).
- `GET /deals/:id`, `GET /deals/:id/stage-history`, `PATCH /deals/:id` (`version`), `DELETE /deals/:id`.
- `POST /deals/:id/stage` — Body: `{ stageId, version, lossReason?, reopenReason? }`.
- `POST /deals/:id/won` — Body: `{ value, version }`. Records actual close amount & attribution.
- `POST /deals/:id/lost` — Body: `{ lossReason, version }`.

### Activities, Tasks, Meetings & My Day (`modules/activities/dailyWorkRoutes.ts`)
- `GET /activities` — Query: `type`, `entityType`, `entityId`, `page`, `pageSize`.
- `POST /activities` — Body: `{ type: 'call'|'meeting'|'email'|'note', description, title?, callOutcome?, relatedRecord }`. Resolves authorized `@mentions` and sends notifications.
- `GET /tasks`, `POST /tasks`, `PATCH /tasks/:id` (increments `schedule_version` on reschedule), `DELETE /tasks/:id`, `POST /tasks/:id/toggle`.
- `GET /meetings?from=YYYY-MM-DD&to=YYYY-MM-DD`, `POST /meetings`, `POST /meetings/:id/outcome`.
- `GET /my-day?date=YYYY-MM-DD` — Overdue tasks, selected-day tasks, and selected-day meetings in `Asia/Dhaka`.

### Dashboard, Reports & Search (`modules/dashboard/dashboardReportsSearchRoutes.ts`)
- `GET /dashboard?period=month|lastMonth|quarter` — Period KPIs, funnel stages, source segments, target attainment, recent leads.
- `GET /reports?pipelineId=...` — All 7 scoped analytics reports in one payload.
- `GET /reports/:reportType` — Individual report slice endpoint.
- `GET /search?q=...` — Permission-scoped search across Leads, Contacts, Companies, and Deals.

### Imports, Exports, Attachments, Custom Fields & Notifications
- `POST /imports/preview` — Multipart CSV/XLSX upload → returns `jobId`, `headers`, `suggestedMapping`, `sampleRows`.
- `GET /imports`, `POST /imports`, `GET /imports/:id`, `GET /imports/:id/failed-csv` (alias `/errors.csv`).
- `POST /exports` & `GET /exports/:id/download` — Scoped CSV export with spreadsheet formula sanitization (`=`, `+`, `-`, `@`).
- `GET /attachments`, `POST /attachments` (multipart `file` + `entityType` + `entityId`), `GET /attachments/:id/download`, `DELETE /attachments/:id`.
- `GET /custom-fields`, `POST /custom-fields` *(Admin)*, `DELETE /custom-fields/:id` *(Admin archive)*.
- `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `POST /notifications/read-all`.

### Audit, Trash, Automations, Settings & Public Web Leads
- `GET /audit` (alias `/audit-logs`) *(Admin)* — Searchable, filterable, paginated immutable audit log.
- `GET /trash` *(Admin)*, `POST /trash/:entityType/:id/restore` *(Admin)*, `DELETE /trash/:entityType/:id` *(Admin permanent purge)*.
- `GET /automations`, `POST /automations` *(Admin)*, `PATCH /automations/:id/toggle` *(Admin)*.
- `GET /settings` — Returns runtime currency, timezone, phone format, reminder lead, max upload bytes, and trash retention days.
- `POST /website-leads` — Public lead capture with round-robin assignment, idempotency key, and non-enumerating duplicate response.

---

## 6. Standalone Outbox Worker (`backend/src/worker.ts` & `jobs/outboxAndWorkerProcessor.ts`)

- **Polling Cadence:** Runs `workerTick()` every **2,000 ms**, claiming up to **50 pending `outbox_events`** under a MySQL advisory lock.
- **Stale Lead Automation Scan:** Executes every **15 ticks (~30 seconds)** to flag leads with no activity past threshold via deduplicated `automation_executions`.
- **30-Minute Task Reminder Revalidation (`executeTaskReminderDelivery`):** Before delivering any reminder, reloads the live task from MySQL and aborts safely if:
  1. Task was deleted or already `completed`;
  2. `task.schedule_version` changed (rescheduled);
  3. `task.assignee_id` changed or assignee was `deactivated`;
  4. Linked parent record was soft-deleted OR assignee's permission to the parent owner was revoked.
  - Deduplicates delivery via `UNIQUE delivery_key` (`rem:<taskId>:v<scheduleVersion>:<assigneeId>:<channel>`).
- **Graceful Shutdown:** Handles `SIGINT` and `SIGTERM` by stopping the poll timer, awaiting the active `currentTick`, and cleanly closing the MySQL connection pool.

---

## 7. Container & Deployment Topology (`docker-compose.yml`)

| Service | Image / Build | Internal / Local Port | Role |
|---|---|---|---|
| `mysql` | `mysql:8.0.41` | `127.0.0.1:3308 -> 3306` | Authoritative InnoDB database (`utf8mb4`, UTC). |
| `redis` | `redis:7.4.2-alpine` | `127.0.0.1:6381 -> 6379` | Optional auxiliary cache/queue infrastructure (not required by SQL outbox worker). |
| `mailpit` | `axllent/mailpit:v1.22.3` | `1025` (SMTP) / `8025` (Web UI) | Local development email capture. |
| `api` | `./server/Dockerfile` (`node dist/server.js`) | `127.0.0.1:4001 -> 4001` | Express 5 REST API (`AUTO_MIGRATE=true`). |
| `worker` | `./server/Dockerfile` (`node dist/worker.js`) | *(no HTTP port)* | Standalone SQL outbox & reminder processor. |
| `web` | `frontend/Dockerfile` (Nginx Alpine + `frontend/nginx.conf`) | `127.0.0.1:5173 -> 80` | Static React SPA serving built `dist/` with SPA fallback. |
