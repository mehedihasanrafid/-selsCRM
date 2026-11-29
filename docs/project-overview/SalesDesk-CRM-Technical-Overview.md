# SalesDesk CRM - Technical Project Overview

**Review date:** 29 November 2026  
**Purpose:** Explain the application's scope, architecture, capabilities, technologies, implementation limits, and extension opportunities.

## 1. Application Summary

SalesDesk CRM is a web application for managing customer records, sales opportunities, assigned work, and sales reporting.

Its main workflow is:

**Capture lead -> validate and assign -> qualify -> convert into customer records and a deal -> manage sales stages -> record won or lost outcome -> report results.**

The repository contains a React frontend, an Express API, a separate background worker, SQL migrations, development fixtures, automated tests, and deployment configuration.

The application supports two operating modes:

- **Demo mode:** Runs independently using frontend sample data and browser storage.
- **Live API mode:** Uses server authentication, backend access rules, and MySQL persistence.

The present architecture supports a shared workspace with administrators, managers, executives, teams, and record ownership. A complete multi-tenant SaaS model with isolated customer organizations is not implemented.

## 2. Technology Stack

The versions below describe the declared package lines. Lockfiles determine the exact installed dependency versions.

| Area | Technology | Current use |
|---|---|---|
| Frontend framework | React 18 | Pages, forms, navigation, and interactive components |
| Frontend language | TypeScript 5 | Domain types, component interfaces, and application contracts |
| Routing | React Router 7 | Public pages, protected application routes, and detail URLs |
| Build tooling | Vite 6 | Development server, API proxy, and production bundles |
| Styling | Tailwind CSS 3 | Layout, responsive behavior, and component styling |
| Icons | Lucide React | Application icons |
| Styling utilities | clsx and tailwind-merge | Conditional classes and class merging |
| Backend runtime | Node.js | API and background worker processes |
| Backend framework | Express 5 | HTTP routing and middleware |
| Database | MySQL 8 with InnoDB | Shared application records, transactions, sessions, and background jobs |
| Database access | mysql2 | Connection pooling and parameterized SQL |
| Environment validation | Zod 4 and dotenv | Loading and validating runtime configuration |
| Authentication utilities | Node crypto and bcryptjs | Password hashing, password verification, token generation, and hashing |
| HTTP protection | Helmet, CORS, cookie-parser | Security headers, origin handling, and cookie parsing |
| Upload handling | Multer | Multipart file uploads |
| Email | Nodemailer | SMTP delivery |
| Logging | Pino | Structured application logging with configured sensitive-field redaction |
| Backend tests | Vitest and Supertest | API integration and performance testing |
| Frontend tests | Node test runner | Validation, dates, calculations, browser-data parsing, and action logic |
| Deployment | Docker, Docker Compose, Nginx, Vercel configuration | Container deployment preparation, reverse proxy, and standalone demo hosting |

### Dependencies versus active architecture

Some installed packages should not be mistaken for completed infrastructure:

- **Prisma:** The repository has a `prisma` directory, but the running application uses `mysql2` and direct SQL. Prisma Client is not the active data-access layer.
- **Redis, BullMQ, and ioredis:** These appear in dependencies and development configuration. The current worker processes jobs through MySQL outbox tables.
- **Swagger UI tooling:** An OpenAPI document is available, but installing Swagger UI does not establish that an interactive documentation interface is mounted and maintained.
- **pino-http:** The dependency exists; the application's inspected logging configuration uses Pino directly.

## 3. System Architecture

The live application has four main runtime responsibilities:

```text
Browser
  |
  v
React frontend
  |  HTTP requests to /api/v1
  v
Express API
  +-- Authentication and session checks
  +-- Role, ownership, and relationship permissions
  +-- Input and business-rule validation
  +-- MySQL reads and transactional writes
  +-- Private attachment access
          |
          v
MySQL
  +-- CRM records and relationships
  +-- Sessions and audit history
  +-- Import/export job records
  +-- Transactional outbox
          |
          v
Separate background worker
  +-- Imports
  +-- Reminders
  +-- Supported automation handlers
  +-- Notification and SMTP processing
```

The frontend does not connect directly to MySQL. The API owns authorization and persistence decisions.

The worker runs separately from the API. Starting the API alone does not provide continuous background-job processing.

## 4. Repository Organization

The reviewed checkout is located at `/home/mehedi/Desktop/ selsCRM`.

| Repository area | Responsibility |
|---|---|
| Frontend application entry and routing | Application startup, providers, public pages, and protected routes |
| Feature modules | Leads, contacts, companies, deals, tasks, meetings, reports, and administration |
| Application shell | Desktop sidebar, mobile navigation, top bar, menus, search, and notifications |
| CRM state layer | Shared context contract, demo provider, API provider, and browser-mode actions |
| Demo data | API-shaped sample responses |
| API services | HTTP client, authentication headers, CSRF propagation, response handling, and downloads |
| Shared frontend components | Forms, dialogs, date pickers, attachments, charts, and formatting utilities |
| Backend modules | Express routes grouped by business area |
| Backend policies | Role, owner, team, assignee, and parent-record access checks |
| Backend core | Database connections, transactions, migrations, audit events, and outbox operations |
| Backend integrations | SMTP, private files, and spreadsheet parsing |
| Background jobs | Outbox processing, reminders, and supported automation execution |
| Database resources | SQL migrations and development fixtures |
| Tests | Frontend logic tests, backend integration tests, and performance benchmarks |
| Documentation and deployment files | Setup instructions, API reference, operational notes, CI, and hosting configuration |

The repository is feature-oriented, but substantial business logic remains inside some route files and providers. Extracting smaller services would make maintenance and testing easier.

## 5. Frontend Architecture

### Shared application contract

Pages access CRM data and operations through a common React context.

The context exposes records such as leads, contacts, companies, deals, tasks, and meetings, together with operations such as creating a lead, moving a deal, uploading a file, or completing a task.

A mode-selecting provider loads the appropriate implementation:

| Implementation | Responsibility |
|---|---|
| Demo provider | Read sample responses, perform local changes, and persist browser state |
| API provider | Restore sessions, fetch server records, submit mutations, and handle API failures |

This allows both modes to share much of the same interface.

Sharing a context does not guarantee identical business behavior. Server-enforced uniqueness, authorization, concurrent writes, and persistent background processing remain live-mode responsibilities.

### Existing interface behavior

The frontend includes:

- Protected application navigation.
- A collapsible sidebar with hover expansion.
- Responsive desktop and mobile navigation.
- Lead tables and mobile record cards.
- Kanban and list views for deals.
- Calendar and date-selection components.
- Forms and record-detail screens.
- Global search.
- Notifications and toast feedback.
- Shared dialogs with keyboard and focus handling.
- Dashboard and report charts.
- Lazy loading for page modules and providers.

The original funnel visualization and its Design Board / Live Kanban toggle are retained.

### Server-data handling

In API mode:

- Main lead, contact, company, and deal lists request server pagination.
- Detail URLs fetch records independently of the current list page.
- Dashboard and report screens request backend calculations.
- Global search queries the server.
- Mutations wait for API results.
- API failures do not load sample records as a fallback.

The current API provider refreshes several collections after mutations. This is straightforward but can cause unnecessary requests as the application grows.

## 6. Operating Modes and Persistence

### Demo mode

Demo mode is intended for independent product demonstrations.

It provides:

- Sample records stored in API-style response envelopes.
- Local creation and editing of demonstration records.
- A browser snapshot saved in localStorage.
- Uploaded file bytes stored in IndexedDB.
- Persistence across refreshes in the same browser and origin.
- Demo reset and one JSON download option in Settings.
- A visible Demo indicator.

Important boundaries:

- Browser data is not shared between users or devices.
- Clearing browser storage removes local changes.
- A demo JSON download is not a MySQL backup.
- Role switching demonstrates views; it is not a production authorization boundary.
- Demo CSV import does not establish live Excel-import behavior.
- The browser does not run the persistent server email worker.

### Live API mode

Live mode provides:

- Server-validated sign-in.
- Database-backed sessions.
- Permission-scoped reads and mutations.
- MySQL persistence.
- Authenticated private-file access.
- Background processing through the separate worker.

After refresh, the frontend restores its session through the backend before loading protected application data.

## 7. Functional Modules

### 7.1 Authentication and profile

Implemented capabilities include:

- Email/password sign-in.
- Invalid-credential rejection.
- Active/deactivated account checks.
- Sign-out and session revocation.
- Current-session retrieval.
- Profile editing.
- Authenticated password changes.
- CSRF validation for cookie-authenticated mutations.
- Request rate limiting.

New passwords use scrypt hashing. Verification also supports compatible existing bcrypt hashes. Session-token hashes are stored in the database.

**Incomplete:** Email-based forgotten-password recovery is not implemented.

### 7.2 Users, teams, and targets

The application supports:

- User creation with an initial password.
- User roles and team membership.
- Active and deactivated account states.
- Team records.
- Permitted assignee lookups.
- Monthly sales targets.
- Administrative deactivation with reassignment of open work.
- Session revocation for deactivated users.

The deactivation workflow also invalidates old task-reminder schedules and queues replacement reminders.

### 7.3 Leads

Lead management includes:

- Creating, viewing, editing, and soft deleting records.
- Required-field validation.
- Phone and email normalization.
- Duplicate checking across leads and contacts.
- Source, status, owner, score, budget, notes, tags, and custom fields.
- Search, filtering, sorting, pagination, and saved frontend views.
- Qualification and unqualification.
- Reassignment to permitted active users.
- Conversion into related records.

Reassignment requires a current record version. A conflicting version returns an error instead of silently replacing another user's change.

Some other mutation endpoints still permit omitted versions, so optimistic concurrency is not uniformly mandatory across the API.

### 7.4 Lead conversion

A qualified lead can create related company, contact, and deal records, subject to the selected conversion options and validation.

The backend coordinates conversion inside a transaction:

1. Check access and lead state.
2. Resolve the selected conversion options.
3. Create or link supported related records.
4. Transition identity ownership where required.
5. Validate and save converted custom fields.
6. Record conversion links and audit events.
7. Commit the transaction.

Validation failure rolls back database changes. Regression tests include missing required converted custom fields.

### 7.5 Contacts and companies

Contact capabilities include:

- Identity and communication details.
- Company relationships.
- Designation, department, and stakeholder role.
- Ownership, tags, notes, and custom fields.
- Duplicate detection and contact merging.

Contact merging combines supported information, relinks related work, and retains merge history.

Company capabilities include:

- Account and communication details.
- Industry, address, website, and account classification.
- Related contacts and deals.
- Scoped summaries and activity views.
- Notes, custom fields, and attachments.

The company stakeholder screen displays related contacts and their roles. It is not a complete editable employee hierarchy with arbitrary reporting relationships.

### 7.6 Deals and pipelines

The application supports:

- Configurable pipelines and stages.
- Stage ordering, probabilities, and terminal won/lost states.
- Opportunity values, owners, priorities, expected close dates, and notes.
- Kanban and list views.
- Drag-based stage movement and a stage-selection alternative.
- Stage history.
- Won and lost actions.
- Required loss reasons.
- Administrative reopening of closed deals.
- Filtered pipeline totals and weighted forecasts.

Stage changes pass through backend rules. A visual card movement alone is not the persistence mechanism.

### 7.7 Quotation interface

The deal screen contains a quotation interface with:

- Descriptions, quantities, and unit prices.
- Discount and tax inputs.
- Subtotal and total calculations.
- A quotation preview.
- An action that updates the deal value.

Its current limits are significant:

- Quotation line items are not implemented as a complete database-backed quotation subsystem.
- The synchronization handler updates the deal value; it does not generate and attach the PDF promised by some button labels.
- Preview content contains fixed presentation details.
- Approval records, revisions, issued documents, and document history require further implementation.

It should be described as a partial quotation interface.

### 7.8 Tasks, meetings, and activities

Task functionality includes:

- Scheduling, assignment, priority, and related records.
- Date and time validation.
- Rescheduling and completion.
- Derived overdue status.
- My Day views.
- Reminder scheduling.

Meetings include creation, calendar display, ownership, record relationships, and outcome logging.

Activities record interactions and changes associated with CRM records. Text templates can help populate activity content; this does not constitute a complete outbound email campaign system.

Parent access matters: being assigned a task does not automatically grant access to an otherwise inaccessible customer record.

### 7.9 Dashboard and reports

The dashboard includes lead, open-deal, won-value, overdue-work, source, target, team, and recent-record summaries.

Report screens cover:

- Overview.
- Pipeline funnel.
- Lead sources.
- Salesperson performance.
- Targets and achievement.
- Lost deals.
- Forecasts.

In live mode, calculations come from backend queries.

The funnel's **Design Board** mode displays presentation baseline values. **Live Kanban** mode displays calculated deal counts. Reviewers should not treat baseline values as live business metrics.

Historical reporting still requires reconciliation of legacy timestamps, ownership changes, and target attribution.

### 7.10 Imports and exports

Live import processing provides:

- File preview.
- Column mapping.
- Duplicate-policy selection.
- A maximum of 10,000 data rows per import.
- Durable job records.
- Background processing.
- Row-level results and failed-row downloads.

Supported import formats include CSV, XLSX, and supported XML/HTML spreadsheet XLS content. Legacy binary BIFF XLS requires conversion before import.

Exports provide permission-scoped CSV data for supported record types. Downloads re-evaluate current permissions, including when ownership changed after the export was requested.

CSV output includes formula-injection protection.

### 7.11 Attachments

The application includes:

- Upload handling.
- File-size and supported-type validation.
- Content-signature checks.
- Private storage keys.
- Attachment metadata.
- Permission-checked downloads.
- Deletion operations.

The attachment limit is 10 MB.

Live file bytes use private local storage. S3 or another remote object-storage implementation is not currently available.

### 7.12 Custom fields

Supported custom-field types include:

- Text.
- Number.
- Date.
- Dropdown.
- Checkbox.

Definitions are associated with record types. Backend validation checks required values, types, and options.

Values are represented through record JSON and typed custom-field storage used for filtering. Valid zero and false values are preserved.

### 7.13 Notifications, audit, and trash

Notifications include assignment, mention, and reminder use cases. Reads are recipient-scoped, with parent-record access considered where applicable.

Audit history records supported changes with actor, entity, action, and change details. The application exposes administrative audit reads without general audit-edit endpoints.

Soft-deleted records have an administrative restore workflow and a 30-day restoration window. Dependency rules can prevent unsafe operations.

A restoration window does not prove that every expired file and artifact is automatically cleaned up. Operational cleanup remains unfinished.

### 7.14 Website lead intake

A website-lead endpoint supports:

- Input validation.
- Production webhook-secret verification.
- Rate limiting.
- Honeypot handling.
- Duplicate handling without disclosing existing customer details.
- Idempotency support.
- Assignment using a configured team and round-robin cursor.

Production integration should submit through a trusted website backend so the shared secret is not exposed in public browser code.

## 8. Backend and API Design

The API uses the `/api/v1` prefix and module-based Express routers.

| Area | Representative routes |
|---|---|
| Sessions | `/auth/login`, `/auth/logout`, `/auth/me` |
| Profile | `/profile`, `/auth/change-password` |
| Leads | `/leads`, `/leads/:id/qualify`, `/leads/:id/reassign`, `/leads/:id/convert` |
| Customer records | `/contacts`, `/contacts/merge`, `/companies` |
| Opportunities | `/pipelines`, `/deals`, `/deals/:id/stage`, `/deals/:id/won`, `/deals/:id/lost` |
| Daily work | `/activities`, `/tasks`, `/meetings`, `/my-day` |
| Data transfer | `/imports/preview`, `/imports`, `/exports` |
| Reporting | `/dashboard`, `/reports/:reportType`, `/search` |
| Administration | `/users`, `/teams`, `/targets`, `/custom-fields`, `/audit`, `/trash`, `/automations` |
| Operations | `/health/live`, `/health/ready` |

Successful responses use a data envelope with metadata. List metadata includes pagination and, where applicable, aggregate values.

Errors carry a code, message, validation details, and request identifier. Relevant cases include authentication failure, forbidden actions, inaccessible records, validation errors, duplicate identity, and version conflicts.

The existing OpenAPI document is a reference asset. Route implementation and tests must remain the authority when documentation differs.

## 9. Database and Integrity Model

The schema contains related groups of tables:

| Group | Main records |
|---|---|
| Access and organization | Users, teams, sessions, monthly targets |
| Identity | Canonical persons and identity registry |
| CRM entities | Leads, contacts, companies, deals |
| Sales structure | Pipelines, stages, stage history |
| Work | Activities, mentions, tasks, meetings |
| Configuration | Custom-field definitions and typed values |
| Files and communications | Attachments and notifications |
| History | Audit logs and contact merges |
| Processing | Imports, import rows, exports, outbox events, reminder deliveries |
| Reliability | Idempotency keys and automation executions |

Important implementation choices include:

- InnoDB transactions and foreign keys.
- Parameterized SQL.
- Connection pooling.
- Row locking in selected workflows.
- Unique normalized identity constraints.
- Version columns for concurrency handling.
- Soft-deletion fields.
- Indexes for common ownership, date, status, and scheduling queries.
- `DECIMAL(18,2)` monetary columns.

API representations include decimal strings for monetary accuracy. Presentation numbers also exist; frontend arithmetic, especially quotation calculations, should be reviewed before claiming exact financial precision throughout the application.

New database sessions use UTC. The interface displays configured business time using Asia/Dhaka. Existing timestamp rows were not automatically rewritten.

The application currently assumes BDT and specific phone-normalization rules in multiple places. Adding configuration values alone would not make it fully multi-currency or internationalized.

## 10. Permissions and Security Boundaries

| Role | General record scope | Assignment scope |
|---|---|---|
| Administrator | All permitted workspace records | Active users across teams |
| Manager | Own records and permitted team records | Active members of permitted teams |
| Executive | Own records | Self |

Administrative configuration operations have additional role restrictions. Notifications belong to their recipient rather than inheriting unrestricted administrator access.

The backend resolves identity and current permissions from authenticated session data. Browser-supplied role or scope values are not sufficient authorization.

Existing controls include session expiry and revocation, CSRF checks, ownership filters, relationship checks, rate limiting, upload validation, private downloads, and selected production configuration guards.

Remaining security work includes complete endpoint review, consistent version requirements, distributed rate limiting for multiple API instances, account-recovery design, and credential rotation where previously committed values were real.

These controls have test coverage, but the project has not received a complete independent security audit.

## 11. Background Processing

The worker polls a durable MySQL outbox.

Supported handlers include imports, task reminders, assignment/mention notifications, and specific lead/deal automation behaviors.

Reminder execution rechecks the current task schedule, completion state, assignee, and parent access before delivery.

Outbox processing includes retry attempts and backoff. A database lock serializes draining between competing workers.

Supported automation examples include proposal-stage follow-up tasks and stale-lead notifications.

The automation form is not a general-purpose workflow engine. Saving arbitrary trigger, condition, and action text does not mean the worker can execute every possible rule.

SMTP delivery is not guaranteed exactly once across a crash after provider acceptance. Production delivery and retry behavior still require operational validation.

## 12. Build, Hosting, and Operations

The frontend has separate demo and API build commands. The backend compiles API, worker, and development-seed resources.

Deployment resources include:

- Vercel configuration for the standalone demo.
- Frontend and backend Dockerfiles.
- Development Docker Compose services.
- Nginx API proxy and SPA routing.
- Liveness and database-readiness endpoints.
- GitHub Actions verification.

A live deployment needs the frontend, API, worker, MySQL, SMTP configuration, HTTPS, and persistent private file storage.

Same-origin UI/API hosting is the prepared path. Deploying the demo to Vercel does not deploy the live backend or database.

Docker execution, production hosting, real email delivery, and backup restoration have not all been verified in the selected production environment.

## 13. Verification Evidence

The latest recorded verification produced:

| Check | Recorded result |
|---|---|
| Frontend logic tests | 41 passed |
| Backend integration tests | 28 passed |
| Demo frontend build | Passed |
| API frontend build | Passed |
| Backend TypeScript build | Passed |
| Compiled API readiness | Passed against isolated MySQL |
| Compiled worker startup | Brief startup check completed |
| Browser demo persistence | Created lead remained after refresh |
| Live browser save | Created lead independently read from isolated MySQL |
| Live conversion | Qualified lead converted into linked records |

Backend tests used isolated databases. The existing application database was not reset or reseeded.

These results do not establish complete browser coverage, production infrastructure validation, or acceptance of every workflow.

### Performance result

The recorded benchmark used 100,018 leads:

- Lead-list p95: **1,818.5 ms**.
- Dashboard p95: **2,305.5 ms**.
- Test target: **below 2,000 ms**.

The dashboard failed that target. The benchmark used a temporary MySQL instance with a 256 MB buffer pool while other tests were running. Controlled profiling and another representative load test are required.

## 14. Update and Extension Opportunities

| Area | Possible update | Required work |
|---|---|---|
| Account recovery | Email-based password reset | Expiring single-use tokens, secure storage, delivery, session policy, UI, and tests |
| Quotation management | Persistent quotations and real PDF documents | Quote tables, line items, revisions, numbering, approvals, document generation, and private attachments |
| Data loading | Targeted cache updates | Query caching, invalidation rules, fewer collection-wide refreshes, and loading/error states |
| Large record lookups | Searchable company/contact selectors | Paginated lookup endpoints and accessible search controls |
| Performance | Faster large-data dashboards | Query profiling, aggregate design, indexes, and measured load tests |
| Concurrent editing | Consistent conflict protection | Mandatory versions on applicable mutations and conflict-resolution UI |
| Reporting | Reliable historical attribution | Snapshot rules, timestamp reconciliation, target history, and reconciliation tests |
| Storage | Remote object storage | Storage adapter, access-controlled downloads, upload policy, retention, and restore procedures |
| Automations | Structured workflow execution | Defined triggers, typed conditions/actions, validation, execution records, and retry semantics |
| Notifications | Faster updates | Polling improvements or server push with permission and reconnection handling |
| Operations | Monitoring and recovery | Job visibility, alerts, metrics, artifact cleanup, backups, and restore rehearsals |
| Testing | Full browser regression coverage | Repeatable journeys across roles, files, imports, errors, and responsive layouts |
| Architecture | Smaller business services | Extract domain operations from large routers/providers and add focused service tests |
| API contracts | Stronger frontend/backend alignment | Shared runtime schemas or generated client types with contract checks |
| Internationalization | Additional currencies, locales, and phone formats | Replace hardcoded rules throughout validation, storage, calculations, reports, and UI |
| Multi-tenancy | Multiple isolated customer organizations | Tenant model, scoped constraints, authorization, storage separation, migrations, and isolation tests |
| External integrations | Email/calendar or accounting connections | Authentication, mapping, sync rules, failure handling, and integration tests |

These are extension opportunities. They are not current completed capabilities.

## 15. Delivery Assessment

The repository contains a functioning frontend, an implemented API, a database-backed persistence model, a separate worker, and a prepared standalone demo.

Core integration has automated and selected browser verification. Full production acceptance remains open.

The principal unfinished areas are large-data dashboard performance, complete workflow acceptance, account recovery, quotation document persistence, operational retention, historical-data reconciliation, and production deployment validation.

A technical handover should therefore include the current source, environment-variable reference without secrets, database migrations, API documentation, test evidence, deployment instructions, backup/restore procedure, and an explicitly prioritized remaining-work list.
