# SalesDesk CRM — Phase 0 Analysis, Assumptions & Conflict Resolutions

## 1. Current-State Repository & Requirements Audit

### 1.1 Client Requirements Source
- Reviewed all 6 pages of `/home/mehedi/Downloads/SalesDesk CRM – Client Requirements-2.pdf` (dated Nov 17, 2026, by `@Md Farhad Islam`).
- Required stack: **React + TypeScript** frontend, **Node.js + Express + TypeScript** backend, **MySQL** database, background worker for imports/reminders/automations, fast list queries at **100,000 leads**, one-command startup (`docker compose up --build`), and automated tests for permissions, duplicate detection, and imports.

### 1.2 Frontend Inspection Findings (`/home/mehedi/Desktop/ selsCRM`)
1. **Prototype LocalStorage State**: `frontend/src/state/crm/CRMProvider.tsx` boots with `isAuthenticated = true` and `scopeMode = 'all'`, storing all records in `localStorage` (`salesdesk_v2_*`).
2. **Synchronous Context Actions**: `frontend/src/state/crm/CRMContext.ts` uses synchronous return values for mutations. In API mode, mutations must be asynchronous (`Promise`-based) and callers must `await` confirmation before closing modals or resetting forms.
3. **Unsafe Detail-Page Fallbacks**:
   - `frontend/src/features/leads/pages/LeadDetailPage.tsx` (`rawLeads.find(l => l.id === id) || rawLeads[0]`)
   - `frontend/src/features/deals/pages/DealDetailPage.tsx` (`rawDeals.find(d => d.id === id) || rawDeals[0]`)
   - `frontend/src/features/companies/pages/CompanyDetailPage.tsx` (`visibleCompanies.find(c => c.id === id) || visibleCompanies[0]`)
   - **Fix**: Remove all `|| firstRecord` fallbacks. Fetch detail records via authorized API calls and render an explicit Not Found / Permission Denied state when a record is absent or out of scope.
4. **Activity Visibility Bug**:
   - `frontend/src/state/crm/selectors/visibilitySelectors.ts` currently filters activities by `allowedOwnerIds.includes(a.actorId) || a.actorId === 'system'`.
   - **Fix**: Activity visibility must be governed by the caller's permission to view the **related parent record** (`lead`, `contact`, `company`, or `deal`), never simply by `actorId === 'system'` or the activity author alone.
5. **Malformed Root `salesdesk_crm_db_seed.json`**:
   - Inspection of `/home/mehedi/Desktop/ selsCRM/salesdesk_crm_db_seed.json` confirmed it is **invalid JSON** (lines 14–39 contain accidental pasted text `"teamId": "team-alpha",BD\nSkip navigation...`).
   - **Fix**: Do not execute or parse the corrupted root JSON file as a database dump. Generate a clean, validated relational seed script (`backend/prisma/seed.ts`) and regenerate a valid JSON export.
6. **Seed Identity Overlaps**:
   - In `frontend/src/data/seeds/leadsSeed.ts` and `frontend/src/data/seeds/contactsCompaniesSeed.ts`, several seeded leads (`lead-1`..`lead-10`) share phone numbers and emails with seeded contacts (`cnt-1`..`cnt-9`).
   - **Fix**: In the database seed, leads that correspond to already-created contacts are either seeded with conversion lineage (`convertedAt`, `convertedContactId`, `canonicalPersonId`) or assigned distinct non-conflicting `+880` phone numbers and emails so that strict global active identity uniqueness holds across all 10,000+ (and 100,000) rows.
7. **Simulated Reports, Imports & Attachments**:
   - `ReportsPage.tsx` currently displays static sample arrays instead of database aggregations.
   - `ImportExportPage.tsx` uses an 800ms timer and inserts a single dummy lead.
   - `AttachmentManager.tsx` records metadata in memory without uploading file bytes.
   - **Fix**: Wire all three to real backend endpoints (`/api/v1/reports/*`, `/api/v1/imports/*`, `/api/v1/exports/*`, `/api/v1/attachments/*`).

---

## 2. Recorded Architectural & Business Rule Decisions (Section 6A–6G)

### Decision A: Duplicate Uniqueness vs. Import `"create_anyway"`
- **Conflict**: Section 7 of the client PDF states: *"A phone number or email can belong to only one lead or contact. If someone adds a duplicate, show who already owns it instead of creating a second record."* However, Section 5 under Import and Export states: *"Detect duplicates by phone or email and let the user choose: skip, update existing, or create anyway."*
- **Resolution**:
  - Global uniqueness of normalized Bangladesh phone (`+880...`) and normalized email (`LOWER(TRIM(email))`) across active leads and contacts is strictly enforced at the database level via the `identity_registry` table (`UNIQUE(identity_type, normalized_value)`).
  - `skip` and `update` import policies are fully supported (with `update` verifying that the caller has permission to modify the matched record).
  - Under `create_anyway`, unique rows in the uploaded file are imported normally, while any row colliding with an existing identity is rejected at the row level with error code `DUPLICATE_POLICY_CONFLICT` (`"Strict global phone/email uniqueness is enforced; create_anyway duplicate creation requires an explicit schema exception"`), recorded in `import_rows` and the downloadable failed-rows CSV without rolling back valid rows.
  - **Open Owner Question**: Is `create_anyway` intended to be removed from the UI options, or should it create a quarantined review item without violating active lead/contact uniqueness? Until approved otherwise, strict uniqueness remains the database gate.

### Decision B: Lead Conversion vs. Duplicate Identities
- **Requirement**: Converting a qualified lead into a Contact (and Company / optional Deal) must preserve all lead history without creating a second active prospect for the same person or disabling duplicate checks.
- **Resolution (Canonical Person & Identity Registry Model)**:
  - Each unique prospect/customer identity (`PHONE` or `EMAIL`) is registered in `identity_registry`, which points to a `canonical_person_id` in `canonical_persons` (and tracks `active_lead_id`, `active_contact_id`, and `trashed_until`).
  - While a person is an active unconverted Lead, `identity_registry.active_lead_id = lead.id` and `active_contact_id = NULL`.
  - When the qualified lead is converted (`POST /api/v1/leads/:id/convert`) inside an ACID transaction:
    1. The Lead row is marked `converted_at = NOW()`, `converted_by_id = actor.id`, and linked to `converted_contact_id`, `converted_company_id`, and optional `converted_deal_id`.
    2. The person's rows in `identity_registry` atomically transition from `active_lead_id = lead.id` to `active_contact_id = contact.id` (same `canonical_person_id`).
    3. The converted lead is excluded from active unconverted lead lists by default (or viewable with its conversion badge/lineage), cannot be converted a second time (idempotent retry returns the existing conversion result), and any future attempt to create a new lead or contact with that phone or email is blocked as a duplicate of the active Contact.

### Decision C: Duplicate Owner Disclosure vs. Access Restrictions
- **Requirement**: Section 7 states: *"If someone adds a duplicate, show who already owns it instead of creating a second record"* AND *"Users must never see, search, export or open by URL any record outside their permission level."*
- **Resolution**:
  - When a user attempts to create/edit a lead or contact whose phone or email already exists:
    - If the matching record is **within the caller's permission scope** (own record for Executive, team record for Manager, any record for Admin), the `409 DUPLICATE_IDENTITY` response includes `{ entityType, id, name, company, matchedField, matchedValue, ownerName, redacted: false }`.
    - If the matching record is **outside the caller's permission scope**, the response returns **only** the minimal owner attribution required by the client rule: `{ entityType: 'Lead' | 'Contact', id: 'REDACTED', name: 'Restricted Record', company: 'Restricted', matchedField: 'phone' | 'email', matchedValue, ownerName: existingOwner.name, redacted: true }`. No customer name, company, record ID, URL, or timeline history is leaked.

### Decision D: Company & Relationship Visibility
- **Resolution**:
  - Companies follow the same ownership scope as Leads, Contacts, and Deals:
    - **Executive**: `owner_id = currentUser.id`
    - **Manager**: `owner_id IN (managed team member IDs)`
    - **Admin**: all non-deleted records
  - Linking a record or viewing a Company detail page (`GET /api/v1/companies/:id`) filters nested `contacts`, `deals`, `activities`, and aggregates (`contactsCount`, `dealsCount`, `openDealsValue`) strictly by the caller's permission scope. Linking never grants implicit cross-team visibility.

### Decision E: Soft Delete, 30-Day Restore Window & Identity Reuse
- **Resolution**:
  - Soft-deleting a Lead, Contact, Company, or Deal sets `deleted_at = NOW()` and `deleted_by_id = actor.id`.
  - For soft-deleted Leads and Contacts, their phone/email entries in `identity_registry` remain reserved during the 30-day restore window (`trashed_until = deleted_at + 30 days`).
  - Attempting to restore after 30 days (`NOW() > deleted_at + INTERVAL 30 DAY`) is rejected with `409 RESTORE_WINDOW_EXPIRED` even if the background purge worker has not yet purged the row.
  - Restoring a record revalidates that its owner is active (or prompts/requires an active owner), checks that its identities have no conflict, and clears `deleted_at`/`deleted_by_id`.
  - Soft-deleting a Company with active (non-deleted) child Contacts or Deals is rejected with `409 DEPENDENCY_CONFLICT` unless child records are reassigned or deleted first, preventing silent data loss.
  - Permanent purge (`DELETE /api/v1/trash/:entityType/:id` or automated >30-day cleanup worker) removes the entity and releases its `identity_registry` rows (unless transferred to an active contact).

### Decision F: Lead, Contact & Task Validation / Assignment Rules
- **Lead Requirements**: Non-empty `name`, non-empty `company`, valid Bangladesh phone normalized to `+8801XXXXXXXXX` (or valid `+880` national format), valid allowlisted `source` (`Website`, `Facebook Ads`, `Referral`, `Trade Fair`, `Cold Call`, `LinkedIn`, `Partner`, `Other` — with client source `"Facebook"` mapped to `"Facebook Ads"`), active permitted `ownerId`, optional valid email, non-negative decimal `estimatedBudget`, and validated custom fields.
- **Contact Requirements**: Non-empty `name`, active permitted `ownerId`, and at least one valid identity (`phone` in `+880` format or valid `email`).
- **Task Assignment & Parent Access**:
  - An Executive can assign tasks only to themselves (`assigneeId = currentUser.id`).
  - A Manager can assign tasks to themselves or active members of their managed team.
  - An Admin can assign tasks to any active user.
  - When a task is linked to a parent record (`lead`, `deal`, `contact`, `company`), **both** the caller and the assignee must be authorized to access that parent record.

### Decision G: User Deactivation Policy
- **Resolution**:
  - Deactivating a user (`POST /api/v1/users/:id/deactivate`) requires `version` and a valid active `reassignToUserId` (an active user who is not the user being deactivated).
  - Within a single serializable/locked transaction (`SELECT ... FOR UPDATE`):
    1. All **unconverted, non-deleted leads** owned by the user are reassigned to `reassignToUserId`.
    2. All **open (non-won, non-lost), non-deleted deals** owned by the user are reassigned to `reassignToUserId` (closed Won/Lost deals retain their historical `closed_owner_id` / `owner_id` attribution so historical revenue reports are never rewritten!).
    3. All **unfinished (`status != 'completed'`) tasks** assigned to the user are reassigned to `reassignToUserId`.
    4. All **scheduled future meetings** (`status = 'scheduled'`) owned by the user and **active contacts/companies** owned by the user are also reassigned to `reassignToUserId` so no operational customer record is orphaned under a deactivated owner.
    5. Completed tasks, past activities, audit logs, and historical closed-deal snapshots keep their original actor/owner attribution.
    6. The user's `status` becomes `'deactivated'`, `version` is incremented, all active sessions for that user in `user_sessions` are immediately invalidated (`revoked_at = NOW()`), and queued reminders for the user are cancelled/re-targeted.
