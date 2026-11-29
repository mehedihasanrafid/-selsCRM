# SalesDesk CRM - Requirements, Feature Status and Delivery Checklist

**Review date:** 29 November 2026  
**Purpose:** Trace the client requirements to the current frontend, backend, persistence, verification evidence and remaining acceptance work.

## 1. Scope and Evidence Rules

This document describes the inspected local repair state: branch `repair/demo-and-api`, baseline commit `2b1cb79`, including uncommitted local repairs. It is an engineering acceptance register, not a certificate that all required functionality is complete. No new release commit was created for this documentation.

The six-page client requirements are the baseline. User instructions additionally require preservation of the approved interface, an independent browser-persistent Vercel demo, and protection of the existing application database. Historical inspection reports and backlog rows are supporting evidence; they do not prove a finding is still present or already closed.

Application code and tests were inspected for this document. Test results below are the recorded repair-session results; tests were not rerun merely to produce these documents. No existing application database was reset, seeded, migrated or deleted as part of documentation work.

### Requirement classes

| Class | Meaning |
|---|---|
| Client baseline | Required by the supplied client document unless expressly optional |
| Derived requirement | Necessary to operate or verify a baseline feature; distinguished from a quoted client request |
| User instruction | An additional instruction from the project owner, including demo mode and design preservation |
| Nice to have | The client's automation examples; optional for the original delivery |
| Future enhancement | Outside the initial client scope or not explicitly requested in the baseline |

### Status and priority definitions

| Label | Interpretation |
|---|---|
| Implemented; acceptance pending | Code exists and some evidence may pass; the complete acceptance criteria still require sign-off |
| Partial | A specific required path or integration is absent, incomplete or misleading |
| Clarification required | Conflicting requirements need an approved interpretation |
| Measured target failed | A recorded check did not meet its asserted threshold |
| Prepared; unverified | Configuration or code exists without successful target-environment execution evidence |
| Optional; limited | Specific optional handlers exist; arbitrary configurable behavior is not promised |
| P0 | Data safety, unauthorized disclosure, or foundational deployment blocker; resolve before operational release |
| P1 | Required functionality, correctness, performance or release evidence; resolve before required-feature sign-off |
| P2 | Usability, maintainability or extra-mode acceptance; prioritize according to delivery impact |
| P3 | Optional automation or future extension; not an original required-delivery blocker |

A passing test for a narrow case is not equivalent to a completed feature. Status descriptions deliberately retain their acceptance boundary. No completion percentage is assigned because weighted scope, unresolved clarifications and full acceptance evidence have not been approved.

## 2. Delivery Position and Recorded Verification

The frontend demo and API build paths are prepared; selected live workflows persist in an isolated MySQL database. Full live delivery is not signed off.

| Check | Recorded result | What it establishes |
|---|---|---|
| Frontend logic tests | 41 passed | Covered validation, dates, filtering, calculations, task actions and demo parsing |
| Backend integration tests | 28 passed | Covered API cases in the acceptance and repair suites against isolated MySQL |
| Frontend production builds | Demo and API passed | Bundles compile; this does not prove hosted configuration |
| Backend compilation/readiness | Build and isolated compiled API readiness passed | Compiled startup can connect to the isolated database |
| Worker | Brief compiled startup and recorded job tests | Worker entry point and sampled handlers; not real mailbox delivery |
| Browser demo persistence | Created lead survived refresh | Browser-local persistence at the tested origin |
| Live browser create/convert | Saved lead read from isolated MySQL; qualified and converted | Selected actual UI-to-database integration |
| 100,018-lead benchmark | List p95 1,818.5 ms; dashboard p95 2,305.5 ms | Dashboard failed the test's below-2,000-ms target |
| Production operations | Not independently accepted | Docker, public HTTPS, actual website, SMTP and restore still require evidence |

The performance run used a temporary MySQL instance with a 256 MB buffer pool while other tests were running. Repeat under controlled conditions after profiling; neither the passing list number nor the failing dashboard number defines production capacity alone.

## 3. Scope Clarifications and Exclusions

### Duplicate creation versus uniqueness

The client asks for an import create-anyway option and also requires a phone/email to belong to only one lead or contact. Current code protects uniqueness and reports duplicate rows as failures for that policy. This interpretation needs explicit acceptance. Do not disable uniqueness simply to make a policy label appear to work. See R06-R07 and R25.

### Optional deal on conversion

The baseline specifies conversion into a Contact and Company, with a Deal optional. The UI exposes additional creation choices. Confirm intended existing-record linking and ensure permitted choices cannot accidentally omit the required qualified-person/company result. See R10.

### Features excluded from the original baseline

The client explicitly defers email inbox sync, calling/SMS, WhatsApp integration, invoicing, quotation builder, support tickets, a native mobile app, multiple customer organizations and Bangla language. A responsive mobile web interface remains required.

A partial quotation interface exists, but finishing it is not an original client acceptance blocker. Existing labels promising PDF attachment should still be corrected or the feature clearly marked unavailable. Email-based forgotten-password recovery is also not explicitly listed in the baseline; it is a useful security/usability enhancement to scope separately. Authenticated password changes exist.

The earlier overview's unfinished-feature list must not be interpreted as making every extension a client requirement. This register distinguishes baseline completion from optional additions.

## 4. Requirement Register Summary

| ID | Requirement | Priority | Current position |
|---|---|---|---|
| R01 | Authentication and session lifecycle | P0 | Implemented; release verification pending |
| R02 | Users, roles, teams and assignment lookups | P1 | Implemented; acceptance pending |
| R03 | Own/team/all access on every surface | P0 | Implemented controls; full matrix pending |
| R04 | Safe user deactivation and open-work reassignment | P0 | Implemented; operational acceptance pending |
| R05 | Lead fields, lifecycle and saved edits | P1 | Implemented; full form coverage pending |
| R06 | Phone/email normalization and canonical identity lifecycle | P0 | Implemented; lifecycle edge cases pending |
| R07 | Duplicate feedback and the create-anyway conflict | P1 | Clarification required; current policy enforced |
| R08 | Lead search, filters, sorting, paging and reassignment | P1 | Implemented; scale and filter parity pending |
| R09 | Website contact-form intake | P1 | API implemented; external integration unverified |
| R10 | Qualified-lead conversion with history | P1 | Transactional backend tested; history UI partial |
| R11 | Company page with all contacts, deals and activities | P1 | Partial |
| R12 | Tags and tag filters | P1 | Partial |
| R13 | Duplicate contact merge preserving relationships | P1 | Backend tested; browser acceptance pending |
| R14 | Deal fields and supported edits | P1 | Implemented; editing and lookup acceptance pending |
| R15 | Kanban movement, column totals and list view | P1 | Implemented; browser acceptance pending |
| R16 | Required deal-list filters | P1 | Partial |
| R17 | Lost reasons, closed-deal protection and stage history | P1 | Backend tested; full browser journey pending |
| R18 | Multiple pipelines and safe stage administration | P1 | Implemented; migration acceptance pending |
| R19 | Activity logging and complete record timelines | P1 | Partial |
| R20 | Tasks, meetings, My Day and calendar | P1 | Implemented; full workflow acceptance pending |
| R21 | Email and in-app reminders 30 minutes before due | P1 | Worker tested with captured email; production delivery unverified |
| R22 | Assignment and mention notifications | P1 | Implemented; recipient matrix pending |
| R23 | Deal/company attachments up to 10 MB | P1 | Backend tested; storage acceptance pending |
| R24 | Custom fields on forms, details and list filters | P1 | Partial |
| R25 | Lead and contact spreadsheet imports | P1 | Partial |
| R26 | Filtered list and report CSV export | P1 | Implemented paths; complete parity pending |
| R27 | Scoped dashboard cards and funnel | P1 | Implemented; accuracy and performance gates open |
| R28 | Source, salesperson, loss and forecast reports | P1 | Implemented; historical reconciliation pending |
| R29 | Monthly targets and achievement | P1 | Implemented; history acceptance pending |
| R30 | Soft deletion and 30-day administrative restore | P1 | Implemented; complete lifecycle acceptance pending |
| R31 | Complete create/edit/reassign/delete audit | P1 | Partial |
| R32 | Money precision, business time and date-only values | P1 | Implemented foundations; full reconciliation pending |
| R33 | Durable background processing and retries | P1 | Implemented; failure/recovery acceptance pending |
| R34 | Supported automation examples | P3 | Optional; limited handlers |
| R35 | Responsive lists and dashboard at 100,000 leads | P1 | Measured target failed for dashboard |
| R36 | One-command startup and public live deployment | P0 | Prepared; deployed acceptance unverified |
| R37 | Usable mobile interface and accessible workflows | P2 | Implemented UI; acceptance pending |
| R38 | Automated tests, fixtures, documentation and demo handover | P1 | Partial |
| R39 | Standalone persistent frontend demo | P2 | Implemented; hosted verification pending |
| R40 | Source hygiene, recovery and private configuration | P0 | Partially addressed; recovery evidence pending |

## 5. Access and administration

### R01 - Authentication and session lifecycle

**Source:** Derived from client sections 1, 5 and 7  
**Priority:** P0  
**Status:** Implemented; release verification pending

- **Frontend:** Login, protected routes, loading/error states, session restoration, profile and password-change flows.
- **Backend and persistence:** Database-backed sessions, password verification, CSRF checks, expiry and revocation. MySQL stores users and sessions.
- **Evidence boundary:** Recorded integration tests cover bad credentials, deactivated accounts, logout and CSRF; a wrong password was rejected in the browser.
- **Remaining work:** Full multi-browser expiry, network failure and production-cookie acceptance are not signed off. Forgotten-password recovery is an enhancement, not an explicit baseline requirement.
- **Acceptance criteria:** Correct credentials reach the assigned workspace; wrong credentials fail. Logout invalidates the session. Expired sessions remove protected data. Failed saves retain user input and do not claim success.
- **Traceability:** L01, L02; acceptance: 3

### R02 - Users, roles, teams and assignment lookups

**Source:** Client section 5  
**Priority:** P1  
**Status:** Implemented; acceptance pending

- **Frontend:** Users/Teams screens and owner selectors expose administrative and assignment operations.
- **Backend and persistence:** User creation, role/team updates, team operations and active assignee lookups are implemented in MySQL-backed routes.
- **Evidence boundary:** Role and assignment paths have integration coverage; latest recorded backend suite passed.
- **Remaining work:** Complete role-by-role browser acceptance and accurate empty/large lookup states remain necessary.
- **Acceptance criteria:** Admin creates users and teams; manager/executive cannot elevate role or change unauthorized team membership. Saved assignments persist after reload. Inactive users cannot be selected for new work.
- **Traceability:** L01, L02, L03; acceptance: 1 & 2, 19

### R03 - Own/team/all access on every surface

**Source:** Client sections 5 and 7  
**Priority:** P0  
**Status:** Implemented controls; full matrix pending

- **Frontend:** Live views use server-scoped records and hide demo role switching. Navigation does not replace authorization.
- **Backend and persistence:** Session-resolved actor policy scopes CRUD, relationships, search, aggregates, files and exports. Parent-linked work has additional checks.
- **Evidence boundary:** Recorded tests cover own/team access, inaccessible IDs, escalation attempts, task parent changes and old export downloads.
- **Remaining work:** Membership changes, managed-team changes, historical data, every nested view and every mutation need comprehensive release evidence.
- **Acceptance criteria:** For each role, attempt list, direct URL, search, mutation, nested data, export and file download outside scope. No inaccessible record data is returned; subsequent permission changes revoke earlier access paths.
- **Traceability:** L02, L03, L04, L05, L06; acceptance: 1 & 2; repairs: reassignment/export and task-parent tests

### R04 - Safe user deactivation and open-work reassignment

**Source:** Client section 5  
**Priority:** P0  
**Status:** Implemented; operational acceptance pending

- **Frontend:** Administrative deactivation collects a replacement active owner.
- **Backend and persistence:** Transaction reassigns applicable open work, updates reminder versions and revokes sessions before deactivation completes.
- **Evidence boundary:** Recorded integration tests cover deactivation, reassignment and session cancellation; source queues replacement reminders.
- **Remaining work:** Browser reassignment totals, assignment access after a cross-team replacement and real reminder timing need verification.
- **Acceptance criteria:** Deactivation without a valid replacement fails. Open leads, deals and tasks are transferred atomically. Historical closed-deal attribution remains correct. Old sessions and obsolete reminder schedules stop working.
- **Traceability:** L03, L09; acceptance: 19


## 6. Leads and customer records

### R05 - Lead fields, lifecycle and saved edits

**Source:** Client section 2  
**Priority:** P1  
**Status:** Implemented; full form coverage pending

- **Frontend:** Lead add/edit/detail, status actions, notes, ownership and validation are present.
- **Backend and persistence:** Routes validate and store required lead fields, source/status, notes and supported extensions; soft deletion is supported.
- **Evidence boundary:** Recorded browser creation was read directly from isolated MySQL and survived a live reload; frontend validation tests passed.
- **Remaining work:** All edit fields and optional clearing paths require browser-to-database verification. Sample defaults must not silently become live customer facts.
- **Acceptance criteria:** Create and edit each required field, including clearing optional email/notes; compare UI, API and MySQL after reload. Exercise New, Contacted, Qualified and reasoned Unqualified states.
- **Traceability:** L04, L16; acceptance: identity/lifecycle tests; frontend leadValidation tests

### R06 - Phone/email normalization and canonical identity lifecycle

**Source:** Client section 7  
**Priority:** P0  
**Status:** Implemented; lifecycle edge cases pending

- **Frontend:** Lead/contact forms validate and normalize identity values and display duplicate feedback.
- **Backend and persistence:** Normalized identities and canonical-person links are protected by database uniqueness. Clearing optional contact phone removes its obsolete registry pointer.
- **Evidence boundary:** Recorded tests cover number variants, blank email, concurrent duplicate creation, conversion and cleared-phone reuse.
- **Remaining work:** Full converted-record deletion/restoration, merge aliases and conflicting email/phone matches require further acceptance.
- **Acceptance criteria:** Equivalent phone/email inputs collide consistently; distinct blank emails do not. Conversion does not create a second active identity. Clear, merge, delete and restore paths preserve canonical ownership without orphaning identities.
- **Traceability:** L04, L05; acceptance: 4, 5 & 6, 8, 9, 20 & 21; repairs: contact notes/phone

### R07 - Duplicate feedback and the create-anyway conflict

**Source:** Client sections 5 and 7; clarification required  
**Priority:** P1  
**Status:** Clarification required; current policy enforced

- **Frontend:** Import policy labels distinguish skip, update and duplicate failure; normal forms show duplicate feedback.
- **Backend and persistence:** Global phone/email uniqueness prevents a second active lead/contact identity. Cross-scope updates are rejected; duplicate disclosure is restricted.
- **Evidence boundary:** Recorded import and identity tests exercise current uniqueness and cross-scope protection.
- **Remaining work:** The request to create duplicates anyway conflicts with the global uniqueness requirement. Current behavior reports duplicate rows as failures; client acceptance of this interpretation is not recorded.
- **Acceptance criteria:** Record an approved policy. Under current policy, skip preserves existing records, update changes only authorized matches, and create-anyway creates unique rows but reports duplicates as failures. Restricted feedback reveals only the permitted owner information.
- **Traceability:** L04, L05, L10; acceptance: 4, 5 & 6, 16

### R08 - Lead search, filters, sorting, paging and reassignment

**Source:** Client sections 2, 7 and 8  
**Priority:** P1  
**Status:** Implemented; scale and filter parity pending

- **Frontend:** Lead list sends search/status/source/owner/date/sort/page queries; saved views and bulk actions exist.
- **Backend and persistence:** Server pagination and scope-aware filtering are implemented; reassignment requires a current version.
- **Evidence boundary:** Recorded tests verify reassignment conflicts; browser list showed full server totals; frontend filter/date tests passed.
- **Remaining work:** Every filter/export combination, mixed bulk outcomes and records beyond page 100 need a repeatable browser test. Performance is separately open in R35.
- **Acceptance criteria:** Search an authorized record beyond the initial page, combine filters and sorting, reopen a saved view and inspect a direct detail URL. Two concurrent reassignments using one version produce one winner and one conflict.
- **Traceability:** L04, L16; acceptance: 7; frontend leadViews tests

### R09 - Website contact-form intake

**Source:** Client section 2  
**Priority:** P1  
**Status:** API implemented; external integration unverified

- **Frontend:** A landing-page interface exists; an external production website connection is not independently verified.
- **Backend and persistence:** Website intake validates fields, verifies a production webhook secret, handles idempotency and selects an active owner. Leads persist in MySQL.
- **Evidence boundary:** Recorded integration tests cover intake, duplicate response behavior and round-robin assignment.
- **Remaining work:** The actual website server, secret provisioning, retry behavior and end-to-end production submission remain unverified.
- **Acceptance criteria:** Submit from the intended website, confirm one durable CRM lead with correct source/owner, retry the same submission without duplication, and reject invalid secrets. Do not expose the shared secret in public browser code.
- **Traceability:** L04, L15; acceptance: 22

### R10 - Qualified-lead conversion with history

**Source:** Client section 2  
**Priority:** P1  
**Status:** Transactional backend tested; history UI partial

- **Frontend:** Conversion modal offers company/contact/deal options and converted custom fields; a browser conversion opened a real linked deal.
- **Backend and persistence:** Transaction creates/links supported records, transitions identity ownership, saves custom fields and conversion links, and rolls back failures.
- **Evidence boundary:** Recorded tests verify conversion, idempotency and required-field rollback; browser conversion persisted linked records.
- **Remaining work:** Company/contact creation must match the client baseline, with only Deal optional. Complete inherited history visibility is not established by current cached timelines.
- **Acceptance criteria:** Convert a qualified lead into Contact and Company with optional Deal. Existing authorized records link correctly. All prior history remains reachable. Invalid conversion rolls back every write and retry does not duplicate records.
- **Traceability:** L04, L05, L07, L08; acceptance: 8; repairs: conversion custom fields

### R11 - Company page with all contacts, deals and activities

**Source:** Client section 2  
**Priority:** P1  
**Status:** Partial

- **Frontend:** Company detail filters cached contacts/deals; inspected counters still substitute sample values for some zero or missing facts.
- **Backend and persistence:** Company detail/list endpoints and scoped aggregates exist; related record data is stored in MySQL.
- **Evidence boundary:** Source inspection confirms the first-100 lookup cache and value fallbacks. Recorded tests cover backend scope, not a complete account view.
- **Remaining work:** Load related collections independently with pagination and a real activity timeline. Remove invented live revenue/headcount/value defaults; distinguish zero, unknown and loading.
- **Acceptance criteria:** An account with more than 100 contacts/deals exposes every authorized child and complete paged history. Empty/zero values remain accurate. UI totals match scoped database aggregates and survive reload.
- **Traceability:** L01, L05, L08; source-confirmed gap in CompanyDetailPage

### R12 - Tags and tag filters

**Source:** Client section 2  
**Priority:** P1  
**Status:** Partial

- **Frontend:** Tags are displayed on contacts and supported in record data, but the inspected contact list sends only its search query.
- **Backend and persistence:** Contact and lead routes contain tag storage/filtering support.
- **Evidence boundary:** Source confirms backend tag predicates and missing contact-list filter wiring; broad tag UI acceptance is not recorded.
- **Remaining work:** Expose tag creation/editing where required and connect tag filters to server list/export requests.
- **Acceptance criteria:** Add VIP and Govt tags, combine a tag with search and scope, paginate results, reload and export. UI, API and CSV contain the same authorized tagged records.
- **Traceability:** L04, L05, L10; ContactsPage source inspection

### R13 - Duplicate contact merge preserving relationships

**Source:** Client section 2  
**Priority:** P1  
**Status:** Backend tested; browser acceptance pending

- **Frontend:** Merge modal chooses a primary/secondary contact and survivor values.
- **Backend and persistence:** Merge combines supported fields/tags/custom values and relinks identities and work, retaining merge history.
- **Evidence boundary:** Recorded tests cover permitted merge and out-of-scope rejection; source repairs include meeting/custom-field relinking.
- **Remaining work:** Full preservation of activities, attachments, meetings, tasks, aliases and displayed titles needs one reconciled browser scenario.
- **Acceptance criteria:** After merge, one survivor remains active; every related record and historical event remains reachable; no duplicate active identity is created. Unauthorized or stale merges fail without partial changes.
- **Traceability:** L05, L08; acceptance: 9


## 7. Deals and pipelines

### R14 - Deal fields and supported edits

**Source:** Client section 3  
**Priority:** P1  
**Status:** Implemented; editing and lookup acceptance pending

- **Frontend:** Deal creation/detail/editing support title, relationships, amount, stage, owner and expected close date.
- **Backend and persistence:** Routes persist deal fields and enforce linked-record access; notes updates are saved.
- **Evidence boundary:** Recorded tests cover exact amount/date storage and related permission rules.
- **Remaining work:** Relation selectors use loaded lookup records and text/name matching; complete all-field editing, empty states and records beyond that cache need verification.
- **Acceptance criteria:** Select actual authorized company/contact IDs, including late-page records; edit every supported field and reload. No seed ID, invented relationship or silently ignored field is saved.
- **Traceability:** L05, L07, L17; acceptance: 13 & 14

### R15 - Kanban movement, column totals and list view

**Source:** Client section 3  
**Priority:** P1  
**Status:** Implemented; browser acceptance pending

- **Frontend:** Kanban/list views, drag/drop and stage selection are present. Column counts/value use server summaries in live mode.
- **Backend and persistence:** Stage endpoints enforce business rules; list metadata aggregates across the filtered result, not one page.
- **Evidence boundary:** Recorded regression reconciles a one-row page with full filtered stage/pipeline totals.
- **Remaining work:** Complete drag, keyboard/touch, multi-page movement and refresh error cases are not signed off.
- **Acceptance criteria:** Move an open deal through supported stages; verify history, server value/counts and a reload. Failed moves leave correct state. Header totals reconcile with the full filtered dataset.
- **Traceability:** L07, L17; repairs: full-page aggregate test

### R16 - Required deal-list filters

**Source:** Client section 3  
**Priority:** P1  
**Status:** Partial

- **Frontend:** The inspected list exposes pipeline, owner and search; stage, value-range and close-date filter controls are absent.
- **Backend and persistence:** Deal list and export routes support additional stage/value/close-date query conditions.
- **Evidence boundary:** Source confirms a frontend/backend capability gap.
- **Remaining work:** Add the required controls and consistent query/reset/pagination/export behavior.
- **Acceptance criteria:** Apply owner, stage, minimum/maximum value and inclusive close-date range individually and together. List totals, Kanban summaries and exported CSV match the same filtered authorized result.
- **Traceability:** L07, L10, L17; source-confirmed gap in DealsPage

### R17 - Lost reasons, closed-deal protection and stage history

**Source:** Client sections 3 and 7  
**Priority:** P1  
**Status:** Backend tested; full browser journey pending

- **Frontend:** Won/lost controls and stage views exist; lost actions request a reason.
- **Backend and persistence:** All supported transition paths check lost reasons and restrict reopening to admin; stage changes store actor and time.
- **Evidence boundary:** Recorded integration tests exercise lost-reason bypass attempts and admin-only reopening.
- **Remaining work:** Browser lead-to-won/lost/reopen acceptance and consistent history display across administration paths remain open.
- **Acceptance criteria:** Each transition records from/to/who/when. Lost without a valid reason fails. Managers/executives cannot reopen by any API path. Admin reopening succeeds and is auditable.
- **Traceability:** L07, L12, L17; acceptance: 10, 11

### R18 - Multiple pipelines and safe stage administration

**Source:** Client section 3  
**Priority:** P1  
**Status:** Implemented; migration acceptance pending

- **Frontend:** Administrative pipeline/stage screens expose configuration and ordering.
- **Backend and persistence:** Routes support pipeline configuration and in-use stage migration; migrated deals use normal transition rules.
- **Evidence boundary:** Recorded tests cover custom pipelines and prevention of unsafe stage deletion.
- **Remaining work:** Verify terminal-stage migrations, probabilities, order conflicts and active-board refresh as a complete scenario.
- **Acceptance criteria:** Create a second pipeline with its own stages. In-use stages cannot disappear without explicit valid migration; won/lost/reopen rules and stage history still apply.
- **Traceability:** L07; acceptance: 11


## 8. Daily work and communication

### R19 - Activity logging and complete record timelines

**Source:** Client section 4  
**Priority:** P1  
**Status:** Partial

- **Frontend:** Activity forms exist, but detail pages filter a globally fetched activity collection whose default page size is 50.
- **Backend and persistence:** Activities endpoint supports scoped entity-specific pagination. Conversion/history links and audit events exist but must be reconciled across views.
- **Evidence boundary:** Source confirms the global-page timeline limitation; recorded tests cover permissions and meeting-outcome idempotency.
- **Remaining work:** Use record-specific paginated queries and include required edits, stage changes, reassignments and inherited history.
- **Acceptance criteria:** Create more than 50 events across records; each record exposes its complete authorized history, newest first. Calls retain outcomes, mentions resolve correctly, and conversion does not hide earlier events.
- **Traceability:** L01, L08, L16, L17; acceptance: 13 & 14

### R20 - Tasks, meetings, My Day and calendar

**Source:** Client section 4  
**Priority:** P1  
**Status:** Implemented; full workflow acceptance pending

- **Frontend:** Task forms, completion/rescheduling, My Day and a navigable weekly meeting calendar are present.
- **Backend and persistence:** MySQL stores due dates/times, assignments, parent relationships and meeting outcomes. Parent access is enforced on key paths.
- **Evidence boundary:** Recorded date/task tests and backend My Day/outcome tests passed; task-parent permission regression exists.
- **Remaining work:** Verify arbitrary business dates, no-record states, cross-team moves, mobile interactions and large collections.
- **Acceptance criteria:** Today, overdue and meeting lists use the selected business date and real schedules. Invalid dates/times fail. Assignee and parent permissions remain valid after later record transfers.
- **Traceability:** L08, L09; acceptance: 13 & 14; frontend taskActions/calendar/dates tests

### R21 - Email and in-app reminders 30 minutes before due

**Source:** Client section 4  
**Priority:** P1  
**Status:** Worker tested with captured email; production delivery unverified

- **Frontend:** Task scheduling drives reminder work; notifications are visible in the application.
- **Backend and persistence:** Durable schedule/version records, retries and recipient/parent checks protect reminder processing. SMTP sends are required outside test mode.
- **Evidence boundary:** Recorded reminder tests use captured email, obsolete-version checks and retry deduplication; they do not prove a message reached a real mailbox.
- **Remaining work:** Validate real provider configuration, clock behavior, worker restart, SMTP failure/recovery and acceptable at-least-once behavior.
- **Acceptance criteria:** A future task produces a reminder at the intended offset. Rescheduling/completion/deactivation revoke old delivery. Provider outage retries visibly; restoration delivers to the authorized recipient without falsely recorded success.
- **Traceability:** L08, L09; acceptance: 15; repairs: competing outbox workers

### R22 - Assignment and mention notifications

**Source:** Client section 4  
**Priority:** P1  
**Status:** Implemented; recipient matrix pending

- **Frontend:** Notification menu/page support read and mark-read flows.
- **Backend and persistence:** Outbox handlers create assignment/mention notifications; reads and dispatch consider recipient and parent permissions.
- **Evidence boundary:** Recorded tests and source show recipient-scoped reads and runtime revalidation.
- **Remaining work:** Full note-mention UI behavior, deal assignment, ownership/team changes and notification history paging need acceptance.
- **Acceptance criteria:** Assign lead/deal and mention a permitted user; only intended recipients receive appropriate links. Revoke parent access and verify old notification contexts do not disclose inaccessible records.
- **Traceability:** L02, L08, L09; source plus recorded role tests

### R23 - Deal/company attachments up to 10 MB

**Source:** Client section 4  
**Priority:** P1  
**Status:** Backend tested; storage acceptance pending

- **Frontend:** File controls upload actual content and request authenticated downloads.
- **Backend and persistence:** Metadata is in MySQL; private bytes are local files. Size/type/signature and parent access checks are implemented.
- **Evidence boundary:** Recorded integration covers the 10 MB boundary, spoofed content, traversal handling and parent scope.
- **Remaining work:** Full browser byte-for-byte download, restart persistence, file deletion and production restore remain unverified.
- **Acceptance criteria:** Upload supported files below/at the limit, reject above-limit or invalid content, download identical bytes after restart, and deny access after parent ownership/scope changes.
- **Traceability:** L06; acceptance: 18


## 9. Configuration and data transfer

### R24 - Custom fields on forms, details and list filters

**Source:** Client section 5  
**Priority:** P1  
**Status:** Partial

- **Frontend:** Definition builder and shared form/detail sections exist; complete custom-field list-filter UI is not wired across entities.
- **Backend and persistence:** Definitions and typed values support required/type/options validation and selected lead filtering; JSON/typed-row synchronization was repaired.
- **Evidence boundary:** Recorded tests cover zero/false values, lead filtering and conversion rollback.
- **Remaining work:** Verify every entity edit/clear path and expose filtering and import mappings consistently.
- **Acceptance criteria:** Create all five field types on leads, contacts, companies and deals; require them, save/edit/clear values, reload and filter/export results. Invalid values fail, while zero and false remain valid.
- **Traceability:** L04, L05, L06, L07; acceptance: 12; repairs: conversion fields

### R25 - Lead and contact spreadsheet imports

**Source:** Client section 5  
**Priority:** P1  
**Status:** Partial

- **Frontend:** Wizard previews real files, maps columns and polls submitted jobs, but sends a lead import and lead custom-field options; a contact selector is absent.
- **Backend and persistence:** Backend accepts lead/contact imports, CSV/XLSX and supported spreadsheet XML/HTML XLS, with 10,000-row limits and durable results.
- **Evidence boundary:** Recorded tests exercise CSV/XLSX processing and preview submission. Binary BIFF XLS is rejected with conversion guidance.
- **Remaining work:** Connect contact import and contact custom-field mapping; accept or clarify supported Excel formats. Test 10,000 rows and invalid mappings through the UI.
- **Acceptance criteria:** Import both entity types with required/custom columns and each approved duplicate policy. 10,001 rows fail safely. Background progress and summary counts reconcile with durable records and downloadable failure reasons.
- **Traceability:** L10; acceptance: 16; repairs: previewed XLSX import

### R26 - Filtered list and report CSV export

**Source:** Client sections 5 and 6  
**Priority:** P1  
**Status:** Implemented paths; complete parity pending

- **Frontend:** Main lists call server exports; report export builds CSV from displayed report payload.
- **Backend and persistence:** Export jobs store filters and regenerate downloads under current authorization; supported output escapes formula-leading values.
- **Evidence boundary:** Recorded tests cover permissions, requested entity types, empty search results and reassignment revoking old export content.
- **Remaining work:** Test every available/required filter, custom fields, every report tab and all pages. Confirm report CSV is complete for its query rather than only visible subsets.
- **Acceptance criteria:** UI results and CSV match for all specified filters and roles. Reassignment/deactivation/member moves revoke old access. Spreadsheet formulas remain data, and expired artifacts cannot be downloaded.
- **Traceability:** L10, L11, L18; acceptance: 17; repairs: entity/search export and old export


## 10. Dashboard and reporting

### R27 - Scoped dashboard cards and funnel

**Source:** Client section 6  
**Priority:** P1  
**Status:** Implemented; accuracy and performance gates open

- **Frontend:** Live dashboard requests server values and defaults to Live Kanban; Design Board remains a selectable presentation baseline.
- **Backend and persistence:** Queries compute scoped lead/deal/task totals, sources, team/target values and funnel stage summaries.
- **Evidence boundary:** Recorded backend and frontend calculation tests passed; known performance failure is R35.
- **Remaining work:** Prevent presentation baselines being mistaken for live metrics; reconcile period labels, custom stages, zero states and legacy data.
- **Acceptance criteria:** For each role/date range, cards and live funnel match independent SQL totals. Empty data remains zero. Design Board values are explicitly identified as presentation data.
- **Traceability:** L11, L18; acceptance: 23 & 24; frontend dashboard tests

### R28 - Source, salesperson, loss and forecast reports

**Source:** Client section 6  
**Priority:** P1  
**Status:** Implemented; historical reconciliation pending

- **Frontend:** Seven report tabs request server results in live mode and expose CSV export.
- **Backend and persistence:** Source attribution, representative metrics, losses and expected-close forecasts are implemented through scoped SQL.
- **Evidence boundary:** Recorded tests check selected aggregate outputs; repairs correct conversion/win counting.
- **Remaining work:** Validate every metric/date boundary, reassignment/deactivation history and source denominator against independent fixtures.
- **Acceptance criteria:** For known dated fixtures, lead and won-deal source counts, revenue, win rate, loss totals and month/next-month stage forecasts match independent expected results for every role and export.
- **Traceability:** L11, L18; acceptance: 23 & 24; repairs: actual conversions/wins

### R29 - Monthly targets and achievement

**Source:** Client section 6  
**Priority:** P1  
**Status:** Implemented; history acceptance pending

- **Frontend:** Targets tab shows achievement and permits current-month setting for permitted users.
- **Backend and persistence:** Monthly target rows are keyed by user/month; target update permissions restrict managers to permitted members.
- **Evidence boundary:** Recorded tests include historical targets and permissions.
- **Remaining work:** Reconcile historical membership/ownership and closed revenue; verify absent/zero targets and changing months through the UI.
- **Acceptance criteria:** Set a target, reload and confirm exact stored value. Achievement equals eligible won revenue for that month. An executive or cross-team manager cannot edit it; zero targets avoid misleading percentages.
- **Traceability:** L03, L11, L18; acceptance: 23 & 24


## 11. Integrity and audit

### R30 - Soft deletion and 30-day administrative restore

**Source:** Client section 7  
**Priority:** P1  
**Status:** Implemented; complete lifecycle acceptance pending

- **Frontend:** Trash/restore controls exist for administrators; normal deletion is soft deletion.
- **Backend and persistence:** Deletion windows, dependency protection and restore/purge operations are implemented; identity restoration has special handling.
- **Evidence boundary:** Recorded tests cover restoration expiry, dependency conflict and administrative access.
- **Remaining work:** Verify converted records, attachments, merge survivors, parent-linked work and uniqueness during full restore cycles.
- **Acceptance criteria:** Delete each core entity and verify exclusion from normal queries. Restore within the window only as admin. Expired restores and identity conflicts fail atomically; dependent records remain consistent.
- **Traceability:** L04, L05, L07, L12; acceptance: 20 & 21

### R31 - Complete create/edit/reassign/delete audit

**Source:** Client section 7  
**Priority:** P1  
**Status:** Partial

- **Frontend:** Admin audit screen filters a cached page; complete change JSON is not fully rendered as old/new field values.
- **Backend and persistence:** Audit storage and write helpers exist, but complete atomic coverage of every mutation has not been demonstrated.
- **Evidence boundary:** Recorded tests establish admin-only access and selected audit events; earlier findings identified missing/detail-limited paths.
- **Remaining work:** Inventory all mutations, require relevant changes in their transaction, expose old/new fields and server paging/filtering.
- **Acceptance criteria:** For each core mutation, independently check exactly the intended committed audit with actor/time/old/new values. Rolled-back changes leave no success audit. Only admin can read all required events, including beyond the initial page.
- **Traceability:** L12, L13; acceptance: 7, 20 & 21

### R32 - Money precision, business time and date-only values

**Source:** Client section 7  
**Priority:** P1  
**Status:** Implemented foundations; full reconciliation pending

- **Frontend:** Formatters support currency display; date/time helpers and calendar tests exist. Some frontend arithmetic still uses numbers.
- **Backend and persistence:** MySQL monetary columns use DECIMAL, amount normalization rejects excess precision, new sessions use UTC, and business dates are handled separately.
- **Evidence boundary:** Recorded tests cover exact amounts, date-only storage, zero/false values and fresh UTC timestamps.
- **Remaining work:** Legacy host-timezone drift was not rewritten; every monetary editing/report path needs reconciliation.
- **Acceptance criteria:** Exact decimal inputs round-trip unchanged and reject excess precision. Midnight/month boundaries remain correct across host/browser zones. Date-only close dates never shift. Historical inconsistencies are identified before sign-off.
- **Traceability:** L07, L11, L14; acceptance: 13 & 14; repairs: UTC/precision


## 12. Reliability and operations

### R33 - Durable background processing and retries

**Source:** Client section 8  
**Priority:** P1  
**Status:** Implemented; failure/recovery acceptance pending

- **Frontend:** UI polls queued imports and reports status instead of claiming immediate completion.
- **Backend and persistence:** A separate MySQL-outbox worker drains jobs, uses a lock to serialize competing workers, and retries failures. Imports and proposal-task effects have transactional safeguards.
- **Evidence boundary:** Recorded tests cover competing workers, reminder retries and actual queued import processing.
- **Remaining work:** Validate process interruption during a row/batch, worker outage, restart, failed-job visibility and SMTP recovery under operational conditions.
- **Acceptance criteria:** Stop/restart the worker during import/reminder activity; committed work is neither silently lost nor reported twice. Failures remain visible and recoverable. API responsiveness stays acceptable while jobs execute.
- **Traceability:** L09, L10, L13; acceptance: 15, 16; repairs: competing workers/preview submission

### R34 - Supported automation examples

**Source:** Client section 5; explicitly nice to have  
**Priority:** P3  
**Status:** Optional; limited handlers

- **Frontend:** Admin can create/toggle rule records; generic free-text configuration exceeds what the worker can execute.
- **Backend and persistence:** Specific handlers support website assignment, stale-lead notifications and proposal follow-up tasks. This is not a general workflow engine.
- **Evidence boundary:** Recorded tests exercise proposal-stage and stale-lead behavior; source stores supported-rule execution markers.
- **Remaining work:** Constrain rule UI to supported structured behavior, or build a real rule engine as a separately accepted extension.
- **Acceptance criteria:** If included in delivery, prove each advertised rule, retries, permissions and disabled-state behavior. Unsupported trigger/condition/action combinations are rejected or clearly unavailable.
- **Traceability:** L09, L12, L15; acceptance: 23 & 24

### R35 - Responsive lists and dashboard at 100,000 leads

**Source:** Client section 8; measured gate derived from test  
**Priority:** P1  
**Status:** Measured target failed for dashboard

- **Frontend:** Server-paged primary lists and server aggregates avoid loading all leads into the browser. Some nested/lookup/timeline caches remain limited.
- **Backend and persistence:** Indexes and a performance benchmark exist. The test asserts p95 below 2,000 ms for sampled list/dashboard requests.
- **Evidence boundary:** Recorded 100,018-lead run: list p95 1,818.5 ms; dashboard p95 2,305.5 ms. Temporary MySQL buffer pool was 256 MB; other tests ran concurrently.
- **Remaining work:** Profile slow queries, cache/aggregation policy and request volume; repeat controlled role/filter/export load. Do not convert this result into a production capacity claim.
- **Acceptance criteria:** Both benchmark targets pass under documented controlled conditions, with measured plans/hardware and representative scopes. Browser paging/filtering remains responsive and totals remain correct; include concurrency and worker load acceptance.
- **Traceability:** L11, L14; performance: leads100k.test.ts

### R36 - One-command startup and public live deployment

**Source:** Client sections 8 and 11  
**Priority:** P0  
**Status:** Prepared; deployed acceptance unverified

- **Frontend:** Demo/API production frontend builds, SPA routing and Nginx proxy configuration exist.
- **Backend and persistence:** Compiled API/worker paths, packaged migrations and guarded empty-development initialization are prepared; Docker Compose describes services.
- **Evidence boundary:** Recorded frontend/backend builds and isolated compiled API readiness passed. Docker image/Compose execution and public production access were not verified.
- **Remaining work:** Run a fresh-host image build/boot, retained-volume restart, live HTTPS/cookie tests, real SMTP and persistent-file backup/restore. A demo-only Vercel URL does not satisfy live API delivery.
- **Acceptance criteria:** One documented command starts a clean development stack without deleting existing volumes. A separate production setup exposes a working live link; all roles can persist authorized records through UI/API/MySQL and restart safely.
- **Traceability:** L14, L19; recorded build/readiness evidence

### R37 - Usable mobile interface and accessible workflows

**Source:** Client section 8; design-preservation instruction  
**Priority:** P2  
**Status:** Implemented UI; acceptance pending

- **Frontend:** Responsive navigation, record cards, calendar controls, focus-managed dialogs and Kanban stage selection exist.
- **Backend and persistence:** Uses the same authorized API; mobile layout does not change data/access rules.
- **Evidence boundary:** Recorded frontend calendar tests passed; selected browser checks were desktop.
- **Remaining work:** Complete touch/keyboard flows, small viewports, zoom, focus restore, validation and file interaction need verification.
- **Acceptance criteria:** A salesperson can create/qualify a lead, move a deal, schedule/complete a task and read a report on a small screen. Dialogs work by keyboard; essential controls are visible without horizontal-page overflow.
- **Traceability:** L16, L17, L20; frontend calendar/date tests

### R38 - Automated tests, fixtures, documentation and demo handover

**Source:** Client sections 8 and 11  
**Priority:** P1  
**Status:** Partial

- **Frontend:** Overview and supporting documents exist; selected browser evidence covers login, persistence and conversion.
- **Backend and persistence:** Integration/performance fixtures, isolated test guards, migration resources and CI workflow exist.
- **Evidence boundary:** Latest recorded: 41 frontend and 28 backend tests passed; the performance suite failed its dashboard target. No new application test run was performed solely to write this document.
- **Remaining work:** Complete repeatable browser release tests; verify the required 3 teams/25 users/10,000+ lead seed in an isolated environment; deliver live role logins, demo, current API/ERD/permission/run documentation and reviewed Git history.
- **Acceptance criteria:** A new reviewer follows the README on a fresh host, runs isolated tests, accesses live admin/manager/executive accounts and watches lead-to-won, duplicate import and manager-dashboard demos. Record commit/build/environment and evidence for each gate.
- **Traceability:** L01-L20; recorded verification plus acceptance/performance tests


## 13. Demo and repository hygiene

### R39 - Standalone persistent frontend demo

**Source:** User instruction; additional delivery mode  
**Priority:** P2  
**Status:** Implemented; hosted verification pending

- **Frontend:** API-shaped sample responses, browser snapshot, IndexedDB files, small Demo indicator and one JSON download/reset location are implemented.
- **Backend and persistence:** Standalone demo does not use the API/database/SMTP worker. Live mode has a separate provider with no sample fallback.
- **Evidence boundary:** Recorded browser lead survived refresh; frontend demo parsing/report tests and demo build passed.
- **Remaining work:** Verify Vercel deployment/deep links, storage quota errors, reset and uploaded-file persistence. Demo configuration must not be represented as shared live data.
- **Acceptance criteria:** A clean visitor can use sample data without a backend; own changes/files survive refresh in the same origin and reset locally. API mode cannot switch into demo scope or claim MySQL persistence from browser storage.
- **Traceability:** L01, L19, L20; frontend demoApi tests and recorded browser evidence

### R40 - Source hygiene, recovery and private configuration

**Source:** Operational acceptance derived from safe delivery  
**Priority:** P0  
**Status:** Partially addressed; recovery evidence pending

- **Frontend:** Frontend environment contains only public build configuration, not database or SMTP credentials.
- **Backend and persistence:** Environment/runtime files were untracked while preserved on disk; ignore/build-context rules exclude them. Reset/test guardrails restrict destructive workflows.
- **Evidence boundary:** Recorded source repair preserved existing application database and local files. Historical secrets remain in earlier Git commits if real values were published.
- **Remaining work:** Rotate actual exposed credentials, review repository history, provision restricted production access, implement/verify expired-artifact cleanup and rehearse backups/restores in isolation.
- **Acceptance criteria:** A fresh clone/container excludes private runtime files. Production uses restricted credentials. Backups restore into a new database/storage directory with record counts and downloaded bytes reconciled. Normal test/start commands never reset the existing application database.
- **Traceability:** L13, L14, L19; isolation guards and source hygiene evidence

## 14. Release Acceptance Scenarios

These scenarios are open until executed against the selected release build with retained evidence. Test data must live in isolated environments. A UI success message alone never proves persistence.

### AC01 - Lead to won deal

1. Sign in as an executive and create a uniquely identifiable lead with supported fields and custom values.
2. Reload; read the record through the authenticated API and independently inspect its isolated MySQL row.
3. Qualify and convert into Contact and Company with a Deal; verify identity links and retained history.
4. Move through the chosen pipeline and mark Won; verify actor/time stage history, recorded closing value and dashboard/report attribution.
5. Repeat with Lost, missing reason, unauthorized reopening and authorized administrative reopening.

### AC02 - Role and ownership changes

1. Prepare admin, manager, executive, another team and an inaccessible record.
2. Exercise list, search, direct URL, related work, activity history, attachment and export before transfer.
3. Reassign/move membership or deactivate the owner; repeat old URLs, downloads, notifications and queued reminder delivery.
4. Prove current permissions apply everywhere. Two concurrent lead reassignments with one version must not both succeed.

### AC03 - Import with duplicate policies

1. Preview real CSV/XLSX for both leads and contacts, including required/custom fields and malformed rows.
2. Exercise the approved skip/update/create-anyway interpretation, same-file replay and cross-team matches.
3. Process through the separate worker; compare summary and error CSV to actual records and identity rows.
4. Check a 10,000-row batch and rejection at 10,001. Interrupt the worker and confirm recovery without falsely completed or duplicated row outcomes.

### AC04 - Manager dashboard and report reconciliation

1. Use independently specified fixtures with open/won/lost deals, multiple sources, zero/missing targets and historical periods.
2. Compare every card, stage total, source conversion, salesperson result, loss group and forecast to independent expected values/SQL.
3. Apply filters, pagination and report CSV export; compare identical scopes and date boundaries.
4. Use more than 100 related records and 50 activities to expose cache truncation. Verify zero values are not replaced with demonstration figures.

### AC05 - Time, reminders and private files

1. Schedule around business midnight, the 30-minute reminder boundary, rescheduling and completion.
2. Verify a real in-app event and actual test-mailbox receipt, including an SMTP outage and recovery.
3. Upload a supported company/deal file and compare downloaded bytes after process restart.
4. Revoke parent access and confirm reminders, contexts and file downloads no longer disclose that record.

### AC06 - Fresh host, restart and restore

1. Build and boot the documented stack on a clean host with separate development storage; record command, image/build identity and health checks.
2. Start the live UI/API/worker with production configuration and HTTPS; verify login and durable save from an external browser.
3. Restart without resetting volumes and verify records and file bytes.
4. Back up the selected test database and private files; restore into a new isolated location and reconcile counts, identity constraints, timelines and downloaded bytes.
5. Verify test/seed scripts reject operational database names and normal startup does not erase data.

## 15. Recommended Finishing Order

| Order | Work package | Requirements | Exit evidence |
|---|---|---|---|
| 1 | Protect operational data and access | R03-R04, R06-R07, R40 | Permission-change matrix, approved duplicate policy, retained data and safe test/reset evidence |
| 2 | Complete required frontend paths | R10-R12, R14, R16, R19, R24-R25, R31 | Required filters, contact import, all-field edits, complete entity timelines, accurate zero states and visible audit changes |
| 3 | Reconcile business totals and large datasets | R08, R15, R26-R29, R32, R35 | Independent expected metrics, full filtered exports, legacy-data review and passing controlled performance run |
| 4 | Prove worker, email and file recovery | R20-R23, R30, R33, R40 | Timing and failure/restart evidence, persistent file bytes, retention and isolated restore rehearsal |
| 5 | Accept hosted delivery and handover | R36-R38 | Fresh-host startup, public live URL, role accounts, required demo flows and current documentation |
| 6 | Finish optional demo/rules or approved extensions | R34, R39 and separately scoped additions | Hosted demo checks and only the automation capabilities actually advertised |

Do not add quotation, inbox sync or multi-tenancy work to the required release merely because a screen or installed dependency suggests it is available. Correct misleading existing labels while keeping scope decisions explicit.

## 16. Client Deliverables and Sign-off Checklist

The following checklist is pending independent acceptance unless a row explicitly describes existing evidence.

| Deliverable or gate | Current position | Sign-off evidence needed |
|---|---|---|
| Requirements analysis, assumptions and user stories | Requirements documents and this register exist; duplicate policy remains a decision | Approved interpretations and requirement-to-scenario mapping |
| Database ERD and custom-field rationale | Schema/migration/reference documentation exists | Reviewed ERD matching actual tables and constraints, storage rationale and lifecycle examples |
| Permission explanation | Policy code and documentation exist | Actual endpoint matrix and role/ownership-change results; reconcile stale documentation claims |
| API documentation | OpenAPI asset exists | Route/request/response/validation parity checked against current code |
| GitHub source and regular commits | Baseline repository exists; repairs are local and not published | Reviewed commits, no runtime/private files, exposed-secret response where applicable |
| Isolated seed: 3 teams, 25 users, 10,000+ leads | Guarded seed script and performance fixture generation exist | Run/count verification in an isolated database; never reseed operational data |
| One-command startup | Configuration prepared | Successful fresh-host build/boot plus retained-data restart |
| Live URL and three role logins | Not verified | Admin, manager and executive access on the actual hosted release |
| Main-flow demo | Selected browser create/qualify/convert observed | Lead-to-won, duplicate import and manager-dashboard demonstration on selected release |
| README/run instructions | Updated local instructions exist | Independent fresh-reviewer walkthrough |
| Required automated tests | Recorded 41 frontend and 28 backend tests passed | Current release run plus complete browser/acceptance coverage and controlled performance result |
| Production email, private files and recovery | Configuration and sampled code tests exist | Real provider receipt, persisted downloads and isolated backup/restore evidence |
| User acceptance | Not signed off | Named client reviewer, accepted cases, remaining exceptions and acceptance date |

Record sign-off as facts: requirement ID, release commit/build, environment, test data identifier, expected/actual result, evidence reference, reviewer, date and any approved exception. Leave unknown reviewer/date fields unset rather than inventing approval.

## 17. Source and Traceability Register

### Primary and supporting documents

- **Client baseline:** `/home/mehedi/Downloads/SalesDesk CRM – Client Requirements-2.pdf`, six pages, sections 1-11. The -3 copy has the same SHA-256 and content.
- **Current recorded delivery evidence:** `/home/mehedi/Desktop/ selsCRM/docs/DELIVERY_STATUS.md`.
- **Current requirements evidence note:** `/home/mehedi/Desktop/ selsCRM/server/docs/requirements-matrix.md`.
- **Historical inspection/backlog:** `/home/mehedi/Desktop/ selsCRM/SalesDesk_CRM_Full_Inspection_and_Improvement_Plan.md` and `/home/mehedi/Desktop/ selsCRM/SalesDesk_CRM_Prioritized_Backlog.csv`. Findings SD-01 through SD-35 are historical; this document does not mark all of them closed.
- **Technical overview:** `/home/mehedi/Desktop/ selsCRM/docs/project-overview/SalesDesk-CRM-Technical-Overview.md`.

### Code-reference key

Code paths below identify review locations, not assertions that every line is correct. An acceptance case still needs execution evidence.

### L01

- `/home/mehedi/Desktop/ selsCRM/src/state/crm/ApiCRMProvider.tsx`
- `/home/mehedi/Desktop/ selsCRM/src/state/crm/CRMProvider.tsx`
- `/home/mehedi/Desktop/ selsCRM/src/state/crm/CRMContext.ts`

### L02

- `/home/mehedi/Desktop/ selsCRM/server/src/modules/auth/authRoutes.ts`
- `/home/mehedi/Desktop/ selsCRM/server/src/middleware/authMiddleware.ts`
- `/home/mehedi/Desktop/ selsCRM/server/src/policies/scopePolicy.ts`

### L03

- `/home/mehedi/Desktop/ selsCRM/server/src/modules/users/usersTeamsRoutes.ts`
- `/home/mehedi/Desktop/ selsCRM/src/features/users-teams/pages/UsersTeamsPage.tsx`

### L04

- `/home/mehedi/Desktop/ selsCRM/server/src/modules/leads/leadsRoutes.ts`
- `/home/mehedi/Desktop/ selsCRM/server/src/utils/identity.ts`

### L05

- `/home/mehedi/Desktop/ selsCRM/server/src/modules/contacts/contactsCompaniesRoutes.ts`
- `/home/mehedi/Desktop/ selsCRM/server/src/modules/contacts/recordFields.ts`

### L06

- `/home/mehedi/Desktop/ selsCRM/server/src/modules/attachments/attachmentsCustomFieldsNotificationsRoutes.ts`
- `/home/mehedi/Desktop/ selsCRM/server/src/modules/custom-fields/customFieldsService.ts`
- `/home/mehedi/Desktop/ selsCRM/server/src/integrations/storageAdapter.ts`

### L07

- `/home/mehedi/Desktop/ selsCRM/server/src/modules/deals/pipelinesDealsRoutes.ts`

### L08

- `/home/mehedi/Desktop/ selsCRM/server/src/modules/activities/dailyWorkRoutes.ts`

### L09

- `/home/mehedi/Desktop/ selsCRM/server/src/jobs/outboxAndWorkerProcessor.ts`
- `/home/mehedi/Desktop/ selsCRM/server/src/integrations/emailAdapter.ts`
- `/home/mehedi/Desktop/ selsCRM/server/src/worker.ts`

### L10

- `/home/mehedi/Desktop/ selsCRM/server/src/modules/imports/importsExportsRoutes.ts`
- `/home/mehedi/Desktop/ selsCRM/server/src/integrations/spreadsheetParser.ts`
- `/home/mehedi/Desktop/ selsCRM/src/features/import-export/pages/ImportExportPage.tsx`

### L11

- `/home/mehedi/Desktop/ selsCRM/server/src/modules/dashboard/dashboardReportsSearchRoutes.ts`

### L12

- `/home/mehedi/Desktop/ selsCRM/server/src/modules/audit/auditTrashAutomationsRoutes.ts`
- `/home/mehedi/Desktop/ selsCRM/src/features/settings/pages/AuditLogPage.tsx`

### L13

- `/home/mehedi/Desktop/ selsCRM/server/src/core/auditOutbox.ts`
- `/home/mehedi/Desktop/ selsCRM/server/tests/isolation.ts`

### L14

- `/home/mehedi/Desktop/ selsCRM/server/src/core/database.ts`
- `/home/mehedi/Desktop/ selsCRM/server/src/core/migrate.ts`
- `/home/mehedi/Desktop/ selsCRM/server/src/core/initializeDevelopment.ts`
- `/home/mehedi/Desktop/ selsCRM/server/src/utils/datesAndMoney.ts`
- `/home/mehedi/Desktop/ selsCRM/server/prisma/seed.ts`

### L15

- `/home/mehedi/Desktop/ selsCRM/server/src/modules/website-leads/websiteLeadsRoutes.ts`
- `/home/mehedi/Desktop/ selsCRM/src/features/landing/pages/LandingPage.tsx`

### L16

- `/home/mehedi/Desktop/ selsCRM/src/features/leads/pages/LeadDetailPage.tsx`
- `/home/mehedi/Desktop/ selsCRM/src/features/leads/hooks/useLeadList.ts`
- `/home/mehedi/Desktop/ selsCRM/src/features/contacts/pages/ContactsPage.tsx`

### L17

- `/home/mehedi/Desktop/ selsCRM/src/features/deals/pages/DealsPage.tsx`
- `/home/mehedi/Desktop/ selsCRM/src/features/deals/pages/DealDetailPage.tsx`
- `/home/mehedi/Desktop/ selsCRM/src/features/deals/components/DealKanbanBoard.tsx`

### L18

- `/home/mehedi/Desktop/ selsCRM/src/features/dashboard/pages/DashboardPage.tsx`
- `/home/mehedi/Desktop/ selsCRM/src/features/reports/pages/ReportsPage.tsx`
- `/home/mehedi/Desktop/ selsCRM/src/features/companies/pages/CompanyDetailPage.tsx`

### L19

- `/home/mehedi/Desktop/ selsCRM/README.md`
- `/home/mehedi/Desktop/ selsCRM/vercel.json`
- `/home/mehedi/Desktop/ selsCRM/nginx.conf`
- `/home/mehedi/Desktop/ selsCRM/docker-compose.yml`
- `/home/mehedi/Desktop/ selsCRM/server/Dockerfile`
- `/home/mehedi/Desktop/ selsCRM/Dockerfile.web`
- `/home/mehedi/Desktop/ selsCRM/.github/workflows/ci.yml`

### L20

- `/home/mehedi/Desktop/ selsCRM/src/state/crm/DemoCRMProvider.tsx`
- `/home/mehedi/Desktop/ selsCRM/src/data/demo/api-responses.json`
- `/home/mehedi/Desktop/ selsCRM/src/state/crm/persistence/crmStorage.ts`
- `/home/mehedi/Desktop/ selsCRM/src/services/demo/fileStore.ts`
- `/home/mehedi/Desktop/ selsCRM/src/shared/ui/Modal.tsx`
- `/home/mehedi/Desktop/ selsCRM/src/layouts/app-shell/AppShell.tsx`

### Test evidence locations

- `/home/mehedi/Desktop/ selsCRM/server/tests/integration/acceptance.test.ts`: 18 test cases with historical category labels, covering core API behaviors. Labels such as 23 & 24 refer to names in this file; they are not separate counted test cases.
- `/home/mehedi/Desktop/ selsCRM/server/tests/integration/repairs.test.ts`: 10 regression cases, including export access, parent task scope, identity clearing, report counts, worker serialization, UTC, full aggregates, previewed import and conversion fields.
- `/home/mehedi/Desktop/ selsCRM/server/tests/performance/leads100k.test.ts`: sampled list/dashboard performance and EXPLAIN check; recorded dashboard threshold failed.
- `/home/mehedi/Desktop/ selsCRM/tests/`: frontend logic suites for calendar, dashboard, dates, demo API data/CSV/report calculations, lead validation, saved views and task actions; latest recorded total 41 tests.

Coverage is sampled and case-specific. No row in this document should be converted to accepted solely because its test file exists or its screen renders.
