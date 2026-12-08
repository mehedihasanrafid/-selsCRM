# SalesDesk CRM V2 — Complete Business Rules, Permission Matrix & KPI Specification

---

## 1. Zero-Browser-Trust Authorization Model

1. **Server-Derived Actor Context:** The backend never trusts client-supplied `role`, `teamId`, `ownerId`, `actorId`, or `scopeMode`. Every request resolves `req.actor` from `user_sessions` joined with live `users` and `teams`.
2. **Immediate Deactivation Cutoff:** Deactivated users are rejected with `401 UNAUTHENTICATED` on any active session and `403 ACCOUNT_DEACTIVATED` at login.
3. **Three-Layer Defense:**
   - **Route Guard:** Categorically barred role actions return `403 FORBIDDEN`.
   - **SQL Scope Layer (`policies/scopePolicy.ts`):** Every `SELECT`, search, report, timeline, and export query injects owner/team SQL filters before reading rows.
   - **Non-Disclosing Object Access:** Requesting, updating, or deleting a record ID outside the caller's scope returns `404 NOT_FOUND` without disclosing existence.

### Complete 22-Resource Role Permission Matrix

| Resource / Action | Sales Executive (`executive`) | Sales Manager (`manager`) | Administrator (`admin`) |
|---|---|---|---|
| **Auth & Profile** (`/auth/*`, `/profile`) | Login/logout, edit own name/phone/designation, change own password. Cannot change role/team/target. | Same as Executive. | Same + full user admin. |
| **Users & Deactivation** (`/users/*`) | `403` on mutations; use `/lookups/assignees` (self). | Read own team members (`GET /users`). Cannot create/edit roles/deactivate (`403`). | Full CRUD, role/team changes, atomic deactivation with work transfer. |
| **Teams** (`/teams/*`) | Read own team summary; mutations `403`. | Read own managed team; mutations `403`. | Full CRUD & manager assignment. |
| **Leads** (`/leads/*`) | CRUD, qualify, unqualify, convert **own** leads. Reassign to others `403`. | CRUD, qualify, unqualify, convert, and reassign within **own team**. | Full access across **all teams**. |
| **Contacts & Merge** (`/contacts/*`) | CRUD **own** contacts; merge only if **both** contacts are owned by self. | CRUD **team** contacts; merge only if **both** belong to own team. | Full CRUD & merge across all contacts. |
| **Companies** (`/companies/*`) | CRUD **own** companies; nested contacts/deals scoped to self. | CRUD **team** companies; nested contacts/deals scoped to team. | Full CRUD & full 360° view across all companies. |
| **Pipelines & Stages** (`/pipelines/*`) | Read-only (`GET /pipelines`); mutations `403`. | Read-only (`GET /pipelines`); mutations `403`. | Full CRUD, stage reordering, default flag, safe stage migration. |
| **Deals & Stage Moves** (`/deals/*`) | CRUD & move **own** open deals. Reopen closed deal `403`. | CRUD & move **team** open deals. Reopen closed deal `403`. | Full CRUD & **Admin-only reopen** (requires `reopenReason`). |
| **Activities & Timelines** (`/activities/*`) | Read/log on **own** records only; `@mentions` notify only users authorized on parent record. | Read/log on **team** records only. | Read/log across all records. |
| **Tasks & My Day** (`/tasks/*`, `/my-day`) | CRUD tasks assigned to **self** linked to accessible records. | CRUD tasks assigned within **own team** linked to accessible records. | Full CRUD across all tasks. |
| **Meetings** (`/meetings/*`) | CRUD & log outcome on **own** meetings. | CRUD & log outcome on **team** meetings. | Full CRUD across all meetings. |
| **Attachments** (`/attachments/*`) | Upload/list/download/delete only if authorized on parent `lead`/`company`/`deal`. | Same (team scope). | Full access across all parent entities. |
| **Custom Fields** (`/custom-fields/*`) | Read definitions; save values on own records; schema mutations `403`. | Read definitions; save values on team records; schema mutations `403`. | Full schema create & archive. |
| **Notifications** (`/notifications/*`) | Read & mark read **own** notifications only. | Read & mark read **own** notifications only. | Read & mark read **own** notifications only. |
| **Dashboard & Reports** (`/dashboard`, `/reports/*`) | Computed over **own** records & own monthly target. | Computed over **managed team** records & team targets. | Computed over **entire organization**. |
| **Monthly Targets** (`/targets/*`) | Read-only own target; `PUT` denied (`403`). | Read & edit (`PUT`) targets for **own managed team members** only. | Read & edit targets for any sales user. |
| **Bulk Imports** (`/imports/*`) | Assign to self; `update` policy restricted to own records (cross-scope matches fail row auth). | Assign within own team; `update` restricted to own team; view own jobs. | Assign across any active user; update any match; view all jobs. |
| **CSV Exports** (`/exports/*`) | Export & download **own** filtered records only (re-authorized at download). | Export & download **team** filtered records only. | Export any filtered dataset. |
| **Global Search** (`/search`) | Searches **own** active records only. | Searches **team** active records only. | Searches all active records. |
| **Audit Log** (`/audit`) | `403 FORBIDDEN`. | `403 FORBIDDEN`. | Read-only immutable history (no edit/delete endpoint). |
| **Trash & Restore** (`/trash/*`) | `403 FORBIDDEN`. | `403 FORBIDDEN`. | View 30-day trash, restore, and permanently purge. |
| **Automations** (`/automations/*`) | Read via UI only / mutations `403`. | Read via UI only / mutations `403`. | Create rules and toggle enable/disable. |

---

## 2. Exact Validation, Concurrency & Data Integrity Rules

### Identity Normalization & Duplicate Protection
- **Bangladesh Phone Format:** Accepts `+8801XXXXXXXXX`, `8801XXXXXXXXX`, `01XXXXXXXXX` (mobile operator prefixes `3–9`); normalizes to `+8801XXXXXXXXX`. Invalid formats return `422 VALIDATION_ERROR`.
- **Email Normalization:** Trimmed and lowercased; blank emails are permitted on leads/contacts without triggering false duplicates.
- **Global Uniqueness (`identity_registry`):** Checked under `FOR UPDATE` row locks across both `leads` and `contacts`. If a duplicate belongs outside the caller's scope, response details are redacted so callers cannot enumerate hidden customers.

### Optimistic Concurrency & Idempotency
- **Versioned Writes:** Lead edits, lead reassignments (single and bulk), customer edits, deal edits/stage moves/closes/reopens, and user edits verify `version`. Stale writes return `409 VERSION_CONFLICT` with `details.currentVersion`.
- **Atomic Bulk Reassignment:** Validates every `{ id, version }` pair and destination owner before modifying any row; if any row is stale or out-of-scope, the entire batch rejects cleanly.
- **Idempotent Operations:** Lead conversion (`POST /leads/:id/convert`), meeting outcome logging, public website lead capture (`idempotency_keys`), and reminder deliveries (`delivery_key`) safely handle retries without duplicating rows.

### Commercial Accounting & Deal Rules
- **Money Scale:** All BDT fields enforce `DECIMAL(18,2)` (exact 2 decimal digits, rejects negative values and excess fractional precision).
- **Unknown vs. Zero (`0002`):** Open leads/deals may leave `estimated_budget`, `value`, and `expected_close` as `NULL` (undiscovered) while allowing confirmed `0.00`.
- **Closed Won:** Requires explicit final booked BDT `value`, sets `closed_at`, `closed_value_bdt`, `closed_owner_id`, and `closed_team_id`.
- **Closed Lost:** Requires `lossReason` ∈ `{ Price, Competitor, No Budget, No Response, Other }` across every stage-change endpoint.
- **Admin Reopen:** Only `admin` may move a Won/Lost deal back to an open stage; requires non-empty `reopenReason` (≤ 191 chars); records `is_reopen = 1` in `deal_stage_history` and preserves the prior close timestamp, amount, and owner in `audit_logs`.
- **Quotation Builder Sync:** Computes `subtotal`, `discountAmt = subtotal * (discountPct / 100)`, `vatAmt = (subtotal - discountAmt) * (vatPct / 100)`, and `grandTotal`; syncs `grandTotal` to `PATCH /deals/:id` (with `version`) and uploads a real `.csv` quote sheet to `/attachments`.

### File Upload, CSV Export & Import Policies
- **Attachment Allowlist & Magic Bytes (`storageAdapter.ts`):** Max `10 MB` (`10,485,760` bytes); allowed extensions `PDF`, `XLSX`, `XLS`, `DOCX`, `PNG`, `JPG`, `JPEG`, `CSV`; binary header bytes must match extension (spoofed files return `422 UNSUPPORTED_FILE_TYPE`); filenames strip path traversal (`../`, slashes, control chars); downloads set `X-Content-Type-Options: nosniff`.
- **CSV Formula Sanitization:** Exported cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` are safely neutralized against spreadsheet formula injection.
- **Import Policies:**
  - `skip`: skips duplicate identities cleanly and logs `DUPLICATE_SKIPPED`.
  - `update`: updates matching records **only if inside caller's scope**; cross-scope matches fail with `FORBIDDEN_DUPLICATE_UPDATE`.
  - `create_anyway`: returns `DUPLICATE_POLICY_CONFLICT` when global identity uniqueness would be violated.

---

## 3. Exact KPI & Reporting Definitions (`Asia/Dhaka`)

All period windows use `Asia/Dhaka` calendar boundaries converted to UTC `[startUtc, endExclusiveUtc)` and exclude soft-deleted (`deleted_at IS NOT NULL`) records.

| KPI / Report | Exact Calculation Rule |
|---|---|
| **New Leads** | `COUNT(*)` of active scoped leads with `created_at >= startUtc AND created_at < endExclusiveUtc`. |
| **Booked Value & Won Count** | `SUM(COALESCE(closed_value_bdt, value))` and `COUNT(*)` of active scoped deals currently in a stage with `is_won = 1` and `closed_at` inside period. |
| **Open Pipeline** | `SUM(value)` (non-null) and `COUNT(*)` of active scoped deals in non-terminal stages (`is_won = 0 AND is_lost = 0`), plus separate count of `unknownOpenValues` (`value IS NULL`). |
| **Weighted Forecast** | `SUM(deal.value * stage.probability / 100)` across open deals in the selected pipeline. |
| **Overdue Tasks** | `COUNT(*)` of authorized tasks where `status = 'pending' AND due_at < NOW()`. |
| **Target Attainment %** | `ROUND((bookedValue / SUM(target_amount_bdt)) * 100)` for active non-admin scoped users with matching monthly targets; returns `N/A` if target sum is `0` or period is unsupported. |
| **7 Live Reports (`/api/v1/reports`)** | 1) `salesPipelineReport` (stage counts & BDT values), 2) `leadConversionReport` (converted / total leads %), 3) `salesByRepReport` (won deals & booked BDT per rep), 4) `salesByTeamReport` (members, won deals & booked BDT per team), 5) `leadSourceReport` (lead counts + chart colors), 6) `lostDealsReport` (count & lost BDT grouped by `loss_reason`), 7) `activitySummaryReport` (count grouped by activity `type`). |
| **Historical Forecast Accuracy** | Explicitly `N/A` until frozen historical forecast snapshots are added. |
