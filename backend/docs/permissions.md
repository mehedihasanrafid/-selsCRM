# SalesDesk CRM — Central Authorization & Permission Matrix

## 1. Core Security Principles

1. **Zero Browser Trust**:
   - The backend never trusts `role`, `teamId`, `ownerId`, `ownerName`, `actorId`, `scopeMode`, or user IDs passed in request headers, query params, or JSON bodies as proof of identity or privilege.
   - Every authenticated request resolves the current user and their live `status`, `role`, `teamId`, and managed team membership directly from the server session store (`user_sessions` joined with `users` and `teams`).
   - If a user is `deactivated`, their session is immediately rejected with `401 UNAUTHENTICATED`.
2. **Defense-in-Depth Enforcement**:
   - **Route Guard Layer**: Rejects unauthenticated callers (`401`) and roles categorically barred from an endpoint (`403 FORBIDDEN`, e.g., Executive calling `/api/v1/audit`, `/api/v1/trash`, `/api/v1/users`, or `/api/v1/pipelines` mutations).
   - **Query Scope Layer (`policies/scopePolicy.ts`)**: Every SQL/Prisma `WHERE` clause for list, detail, search, timeline, report, aggregate, and export queries injects the caller's ownership/team filter before reading rows.
   - **Mutation & Relationship Policy Layer**: Validates that the caller has permission over the target entity, every linked parent/child (`companyId`, `contactId`, `relatedRecord`), and the target `ownerId`/`assigneeId`.
3. **Non-Disclosing Object Responses**:
   - Requesting, updating, or deleting a specific record ID (`GET/PATCH/DELETE /api/v1/leads/:id`, `/deals/:id`, `/contacts/:id`, `/companies/:id`, `/tasks/:id`, `/attachments/:id`) that exists in the database but belongs outside the caller's scope returns a consistent `404 NOT_FOUND` (`"Record not found"`) without serializing or revealing the record's existence.
   - Routes or actions that the caller's role is categorically not permitted to perform (e.g., non-admin reopening a Won/Lost deal, Executive reassigning a lead to another user, Manager modifying another team's monthly target, non-admin accessing `/api/v1/audit` or `/api/v1/trash`) return `403 FORBIDDEN`.

---

## 2. Role & Ownership Scope Definitions

| Role | Allowed Record Owner / Assignee IDs (`allowedUserIds`) | Assignment / Reassignment Authority |
| :--- | :--- | :--- |
| **Sales Executive** (`executive`) | `[currentUser.id]` (strictly own records) | May only assign new records/tasks to `currentUser.id`. Cannot reassign leads/deals to other users. |
| **Sales Manager** (`manager`) | `[currentUser.id, ...activeAndHistoricalTeamMemberIds]` for the team where `team.managerId = currentUser.id` or `user.teamId = currentUser.teamId` | May assign and reassign leads, deals, contacts, companies, tasks, and meetings only among **active members of their managed team** (including themselves). |
| **Administrator** (`admin`) | All users across all teams (`ALL`) | May assign and reassign records to any **active** user across any team. |

---

## 3. Endpoint & Feature Permission Matrix

| Resource / Action | Sales Executive (`executive`) | Sales Manager (`manager`) | Administrator (`admin`) |
| :--- | :--- | :--- | :--- |
| **Auth & Profile** (`/auth/*`, `/profile`) | Login, logout, view `/auth/me`, edit own profile (name, phone, designation), change own password. Cannot change own role, team, or target. | Same as Executive. | Same as Executive + full user management. |
| **Users & Deactivation** (`/users/*`) | Denied (`403`). Use `/lookups/assignees` for permitted assignees (self). | Read team members via `/lookups/assignees` & `/users` (scoped to team). Cannot create/deactivate users or change roles (`403`). | Full CRUD, role assignment, team assignment, and atomic deactivation with work reassignment. |
| **Teams** (`/teams/*`) | Denied (`403`) for mutations; read own team summary. | Read own managed team. Cannot create/delete teams or reassign managers (`403`). | Full CRUD and membership management. |
| **Leads** (`/leads/*`) | CRUD, qualify, unqualify, and convert **own** leads (`ownerId = self`). Cannot reassign to other users (`403`). | CRUD, qualify, unqualify, convert, and reassign leads owned by **own team members** to active members of **own team**. | Full CRUD, qualify, unqualify, convert, and reassign across **all teams**. |
| **Contacts & Merge** (`/contacts/*`) | CRUD **own** contacts. Merge only when **both** primary and secondary contacts are owned by self. | CRUD **team** contacts. Merge only when **both** primary and secondary contacts belong to **own team**. | Full CRUD and merge across all contacts. |
| **Companies** (`/companies/*`) | CRUD **own** companies. Nested contacts, deals, timelines, and totals show only records in Executive's scope. | CRUD **team** companies. Nested contacts, deals, timelines, and totals show only records in Manager's team scope. | Full CRUD and full nested 360° view across all companies. |
| **Pipelines & Stages** (`/pipelines/*`) | Read-only (`GET /pipelines`). Mutations denied (`403`). | Read-only (`GET /pipelines`). Mutations denied (`403`). | Full CRUD, stage ordering, default pipeline selection, and safe stage migration/archiving. |
| **Deals & Stage Moves** (`/deals/*`) | CRUD and move stages on **own** open deals. Marking Lost requires `lossReason`. **Cannot reopen Won/Lost deals (`403`).** | CRUD and move stages on **team** open deals. Marking Lost requires `lossReason`. **Cannot reopen Won/Lost deals (`403`).** | Full CRUD and stage moves on all deals. Marking Lost requires `lossReason`. **May reopen Won/Lost deals (audited).** |
| **Activities & Timelines** (`/activities/*`) | Read/create activities only on **own** leads, contacts, companies, and deals. | Read/create activities only on **team** leads, contacts, companies, and deals. | Read/create activities on all records. |
| **Tasks & My Day** (`/tasks/*`, `/my-day`) | CRUD tasks where `assigneeId = self` and optional linked record is accessible to self. | CRUD tasks where `assigneeId` is in **own team** and optional linked record is accessible to both caller and assignee. | Full CRUD on all tasks. |
| **Meetings** (`/meetings/*`) | CRUD and log outcome on **own** meetings (`ownerId = self`) linked to accessible records. | CRUD and log outcome on **team** meetings linked to accessible records. | Full CRUD and log outcome on all meetings. |
| **Attachments** (`/attachments/*`) | Upload, list, download, delete attachments only when caller has access to the parent `deal`, `company`, or `lead`. | Upload, list, download, delete attachments only when caller has access to the parent `deal`, `company`, or `lead`. | Full access across all parent entities. |
| **Custom Fields** (`/custom-fields/*`) | Read definitions (`GET /custom-fields`); edit custom field values on own records. Cannot create/delete definitions (`403`). | Read definitions (`GET /custom-fields`); edit custom field values on team records. Cannot create/delete definitions (`403`). | Full CRUD / archive on custom field definitions. |
| **Notifications** (`/notifications/*`) | Read and mark read **only own** notifications (`recipientId = self`). | Read and mark read **only own** notifications (`recipientId = self`). | Read and mark read **only own** notifications (`recipientId = self`). |
| **Dashboard & Reports** (`/dashboard`, `/reports/*`) | Computed strictly over **own** records and **own** monthly target. | Computed strictly over **managed team** records and **managed team** targets. | Computed over **all** company records and targets (with optional team/pipeline filters). |
| **Monthly Sales Targets** (`/targets/*`) | Read-only for **own** monthly target (`GET /targets`). `PUT` denied (`403`). | Read and set (`PUT /targets/:userId/:month`) targets **only for members of own managed team**. Cross-team target edits denied (`403`). | Read and set monthly targets for any sales user across all teams. |
| **Imports** (`/imports/*`) | May import leads/contacts assigned to **self**. `update` policy may only update records already owned by **self**; matches owned by others fail row-level authorization without leaking details. | May import leads/contacts assigned to active members of **own team**. `update` policy may only update records owned by **own team**; cross-team matches fail row-level authorization. View/download only own import jobs. | May import and assign across all active users and update any matching record. View all import jobs. |
| **Exports** (`/exports/*`) | Export only **own** filtered records and reports. Download only own export artifacts (re-authorized at download time). | Export only **team** filtered records and reports. Download only own export artifacts (re-authorized at download time). | Export any filtered list or report. |
| **Global Search** (`/search`) | Searches only **own** leads, contacts, companies, and deals. | Searches only **team** leads, contacts, companies, and deals. | Searches all non-deleted leads, contacts, companies, and deals. |
| **Audit Log** (`/audit/*`) | Denied (`403 FORBIDDEN`). | Denied (`403 FORBIDDEN`). | Read-only access + CSV export. No mutation or deletion endpoint exists for any role. |
| **Trash & Restore** (`/trash/*`) | Denied (`403 FORBIDDEN`). | Denied (`403 FORBIDDEN`). | List soft-deleted items, restore within 30 days, and permanently purge. |
| **Automations** (`/automations/*`) | Denied (`403 FORBIDDEN`). | Denied (`403 FORBIDDEN`). | Full CRUD, enable/disable toggle, and execution history inspection. |
