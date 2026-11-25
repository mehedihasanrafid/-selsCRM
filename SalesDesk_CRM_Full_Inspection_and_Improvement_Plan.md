# SalesDesk CRM: Full Project Inspection and Improvement Plan

**Inspection date:** 25 November 2026, Asia/Dhaka  
**Project inspected:** `/home/mehedi/Desktop/ selsCRM` (the directory name starts with a space)  
**Scope:** Existing working files, not just the last Git commit  
**Purpose:** Explain what exists, verify important claims, identify defects, and provide an ordered plan for finishing and improving the CRM.

## Contents

- [1. Executive assessment](#1-executive-assessment)
- [2. What was inspected and how conclusions were formed](#2-what-was-inspected-and-how-conclusions-were-formed)
- [3. Architecture: intended and currently implemented](#3-architecture-intended-and-currently-implemented)
- [4. Verification results](#4-verification-results)
- [5. Original requirements compared with current behavior](#5-original-requirements-compared-with-current-behavior)
- [6. Prioritized issue register](#6-prioritized-issue-register)
- [7. Detailed findings and acceptance criteria](#7-detailed-findings-and-acceptance-criteria)
- [8. Target architecture and implementation approach](#8-target-architecture-and-implementation-approach)
- [9. Ordered delivery roadmap](#9-ordered-delivery-roadmap)
- [10. Feature improvement specification](#10-feature-improvement-specification)
- [11. Testing and release gates](#11-testing-and-release-gates)
- [12. How to continue safely with AI assistance](#12-how-to-continue-safely-with-ai-assistance)
- [13. Decisions that need business input](#13-decisions-that-need-business-input)
- [14. Repository and documentation handoff](#14-repository-and-documentation-handoff)

## 1. Executive assessment

**Keep and improve this project. Do not deploy the current snapshot to real sales users yet.** There is substantial useful work: a recognizable design system, modular frontend features, a broad Express API, MySQL transactions, server-side ownership policies, identity deduplication, background-job foundations, and automated tests. Rebuilding everything would discard valuable implementation.

The largest problem is the gap between the demonstration frontend and the backend. The documentation says these are fully integrated, but the frontend currently performs only startup API reads. Most user actions still update local React state; login does not submit the password to the API; imports, attachments, reports and password changes contain demonstration behavior. A successful toast or a complete-looking screen is therefore not proof that a business operation reached MySQL.

There are also genuine backend defects. Isolated probes reproduced stale-export access after reassignment, task parent-data disclosure, ignored contact edits, incorrect report totals, shifted CSV columns, optional concurrency protection and lost replacement reminders. The production start command fails after a successful build. These are concrete release blockers, not reasons to discard the architecture.

**Recommended order:** preserve the current work; make tests/data operations safe; fix deployment and live authentication; close access-control gaps; connect one complete lead-to-deal journey; finish remaining integration; reconcile reports/imports/custom fields; then optimize and polish.

### What is strong and worth preserving

- Feature-oriented frontend folders and shared UI/date/filter helpers provide useful structure.
- Lead validation preserves failed form inputs and includes meaningful duplicate/date tests.
- Server-side session lookup and ownership policy are stronger than simply hiding UI controls.
- MySQL transactions, row locks, parameterized queries and a database identity uniqueness constraint are appropriate foundations for this CRM.
- `DECIMAL(18,2)`, BigInt paisa arithmetic and explicit Asia/Dhaka date boundaries show attention to local business requirements.
- Conversion, contact merge, private attachment storage, optimistic version fields and outbox events already have substantial implementations.
- Existing frontend tests, backend acceptance tests and a 100,000-lead benchmark provide a base to extend.
- The desktop shell, mobile navigation, lead cards and SVG charts can be retained while their data flow is repaired.

### Readiness by area

| Area | Assessment | Reason |
|---|---|---|
| Visual prototype | Substantial | Many usable screens, forms and layouts; some demonstration figures and dated defaults remain |
| Frontend production behavior | Incomplete | Real authentication, persistent mutations and server pagination are missing |
| Backend core domain | Substantial, needs correction | Good foundations; demonstrated authorization, reporting and edit/lifecycle gaps |
| Database design | Useful foundation | 33 SQL application tables; incomplete Prisma artifact and some integrity gaps |
| Background reliability | Incomplete | Unclaimed polling, non-atomic side effects and false-success email delivery |
| Reporting trustworthiness | Incomplete | Static frontend reports and inconsistent backend report implementations |
| Automated verification | Useful but insufficient | Existing checks pass while important user journeys fail or are untested |
| Deployment | Blocked in current snapshot | Compiled-path and Docker build/start/seed inconsistencies |
| Production operations | Not demonstrated | HTTPS/reverse proxy, backup restore, retention, monitoring and real email still require release verification |

No percentage-complete estimate is assigned: screen count is not a reliable measure of functional completion.

## 2. What was inspected and how conclusions were formed

The inventory contains **256 project files outside dependency/build/Git internals**, including **152 first-party source/test files and 33,499 lines in those source/test areas**. This includes 113 frontend source files, 30 backend source files, six frontend test files plus their loader, and two backend test files. SQL migrations, seeds, documentation, configuration and design assets were inspected separately. The SQL migration creates **33 application tables**, rather than the 26 stated in some documentation.

The inspection covered:

- Root configuration, package manifests/lockfiles, README, environment examples, Dockerfiles, Compose and CI.
- Frontend routing, shell, provider, persistence, selectors, all four action modules, shared UI/date/money/filter utilities and the feature modules.
- Backend authentication, ownership policies, all route modules, database/transaction/migration helpers, imports/exports, private file storage, email and workers.
- SQL schema, partial Prisma schema, deterministic/synthetic seeds, root JSON, tests, requirements matrix and operations/integration documentation.
- The design specification and representative reference images, plus desktop and 390x844 mobile dashboard/lead-list spot checks in a local preview.
- All six pages of the locally referenced client requirements PDF, dated 17 November 2026. Its text was extracted; the first page was also rendered and visually checked. Business scope comparisons below use that PDF.
- Git status/history and archive/file metadata. Runtime upload binaries and dependency source trees were inventoried rather than treated as application code to audit line by line. Local `.env` values and customer-file contents are not reproduced in this report.

**Method:** repository-wide inventory/static inspection, targeted deep code review, existing test/build execution and additional focused probes using fabricated seeded data. This is not a claim that every possible browser state, every uploaded file, every dependency implementation or every production threat has been exhaustively verified. Findings distinguish **Reproduced**, **Source confirmed**, and **Verification gap/source-derived risk**.

### Preservation and test isolation

The application source was reviewed at the Desktop path. Build/test work ran from a separate inspection copy under the chat workspace. Three separate databases on a new local test MySQL instance were used for acceptance, targeted probes and performance. The project's normal database was not started, seeded or modified. Test email ran in `NODE_ENV=test`, so probes did not send reminder messages to people. No application fixes or commits were made as part of this report.

### Git snapshot and provenance

The repository contains two recorded commits, both dated 18 November 2026:

| Commit | Recorded author | Description |
|---|---|---|
| `12c172c` | Mehedi Hasan Rafid | Initial scaffold, design tokens, AppShell, three-role permissions and core views |
| `030105e` | Mehedi Hasan Rafid | Expanded CRM screens, SVG charts and workflows |

Many current files, including the backend, modular frontend folders, CI and documentation, are untracked or modified. The present working tree therefore contains substantially more than the committed project. Preserve that work before reorganizing it.

The documents explicitly mention **Antigravity**, and the design specification names **Codex / Antigravity** in its execution contract. This is consistent with an AI-assisted workflow. The repository does **not** contain sufficient generation logs, conversations or model metadata to independently prove which lines were created by Gemini or which plan was written by ChatGPT. Your account of that history is useful context; the report evaluates the resulting implementation rather than inferring authorship from coding style. No conclusion that a particular model caused a defect is justified by these files.

## 3. Architecture: intended and currently implemented

### Intended production flow

```mermaid
flowchart LR
    Browser[React CRM in browser] -->|Session and CSRF| API[Express API]
    API -->|Authorized reads and transactions| DB[(MySQL)]
    API --> Files[Private file storage]
    DB --> Outbox[Durable outbox]
    Outbox --> Worker[Background worker]
    Worker --> DB
    Worker --> Mail[Email provider]
```

### Current integration boundary

```mermaid
flowchart LR
    UI[React pages and forms] --> Actions[Local state action modules]
    Actions --> State[CRMProvider arrays]
    State -->|Demo mode only| LS[Browser localStorage]
    Boot[Startup effect] -->|13 GET requests| API[Express and MySQL]
    API --> Boot
    Boot --> State
    Forms[Most live mutations] -. Integration missing .-> API
```

The backend is real, but the current frontend is not yet a reliable client for it. Adding a mode flag and an HTTP helper did not finish the integration. Correcting this boundary is the highest-value work in the project.

### Technology inventory

| Layer | Present implementation | Important distinction |
|---|---|---|
| Frontend | React 18, TypeScript, Vite 5, React Router 6, Tailwind 3, Lucide | Strict TypeScript builds, but runtime JSON is largely trusted through generics/`any` |
| Client state | One CRMProvider plus action factories and browser persistence | Local state behavior remains active even in API mode |
| Backend | Express 5, TypeScript, mysql2, bcrypt, cookie sessions, Zod for environment config | Most request validation is handwritten, not shared runtime schemas |
| Database | MySQL 8 InnoDB; SQL migration is the actual schema source | Prisma is a partial four-model design artifact, not the running ORM |
| Jobs | MySQL outbox polling in API and worker | BullMQ/ioredis are installed but not used in current server source |
| Files | Private local filesystem objects, authenticated downloads | S3 is an allowed configuration value without an implemented S3 adapter |
| Email | Captured email table plus best-effort local SMTP | Production acceptance/retry semantics are incomplete |
| Tests | Node test files, Vitest/Supertest integration and serial performance tests | No browser end-to-end coverage |
| Deployment | Docker/Compose definitions, Nginx static frontend | Fresh build/start and remote-browser routing need repair |

## 4. Verification results

All results refer to the inspected working snapshot, executed on **Node 24.17.0, npm 11.13.0 and local MySQL 8.0.46**. This is not the same environment as the Node 20 CI definition or the pinned Node 22/MySQL 8.0.41 Docker images.

| Check | Result | What it establishes / limitation |
|---|---|---|
| Frontend `npm test` | Passed: six file-level runs | The source declares 38 individual tests; the available runner summarized six files. These tests exercise helpers/local actions, not live browser/API integration |
| Frontend `npm run build` | Passed | TypeScript and production bundle generation work |
| Frontend build size | JS 634.67 kB; gzip 160.44 kB | Vite emitted its large-chunk warning; CSS was 44.86 kB / 8.70 kB gzip |
| Backend `npm run typecheck` | Passed | Current TypeScript checks pass |
| Backend `npm run build` | Passed | Compilation succeeds when run with the full source checkout/configuration |
| Backend `npm start` after build | **Failed** | `dist/src/server.js` does not exist; compiler emits `dist/server.js` |
| Backend acceptance suite | Passed: 18 tests, about 20.9 seconds | Broad domain coverage exists, but it missed the separate probe findings |
| 100,000-lead benchmark, repeated under documented memory setting | Passed: one test, about 127.1 seconds including seeding/cleanup | Demonstrates the existing serial benchmark passed locally with 256 MiB database buffer pool; does not prove real user load or full-browser scalability |
| Earlier benchmark attempt | Incomplete run; observed list p95 2,598.9 ms | Used 128 MiB and overlapped targeted checks; exceeded the test's 2,000 ms limit, then the process ended with exit 143 during cleanup. This is recorded as environment-sensitive evidence, not a final universal failure claim |
| Targeted backend probes | Demonstrated bugs listed below | Fabricated records in a separate database; no operational data touched |
| Desktop/mobile browser review | Limited dashboard and lead-list spot checks | Mobile at 390x844 showed usable cards/navigation and no observed page-level horizontal overflow; not all pages/viewports/keyboard states were tested |
| Docker Compose execution | Not run | Docker executable was unavailable; Dockerfile/Compose defects were found by source inspection |
| Backend npm audit | Zero reported known vulnerabilities | Applies to the lockfile/service response at inspection time; not proof of application security |
| Frontend npm audit | 4 affected packages: 1 high, 3 moderate | Vite/esbuild and React Router chains; applicability and upgrade plan in SD-35 |

### Focused probe results

| Probe | Observed result | Finding |
|---|---|---|
| Session contract | `/auth/me` returned `data.user`; `data.role` was absent | SD-06 |
| Export after reassignment | Direct lead GET: 404; old CSV download: 200 and still contained the lead | SD-02 |
| Parent access revoked | Lead GET: 404; task response still included the lead's name | SD-03 |
| Task reassignment through PATCH | 200 when assigning a task to an executive unable to view its parent | SD-03 |
| Contact edit | 200, but submitted notes were ignored | SD-15 |
| Clear optional contact phone | Contact phone became empty; old PHONE registry row remained | SD-16 |
| Conversion report | Database: 1 converted lead; report: 0 | SD-09 |
| Won-deal report | Database: 2 won deals; legacy report: 18 | SD-09 |
| Activity summary scope | Admin and executive received the same global summary | SD-09 |
| Empty CSV header | Email value was shifted into the wrong column | SD-17 |
| Money precision | `1.9999` normalized to `1.99` | SD-23 |
| Missing versions | Two edits without a version both returned 200 | SD-19 |
| User deactivation | 2 tasks reassigned; reminder-event count unchanged at 3 | SD-12 |

The complete performance test checks only a small set of serial list requests and dashboard calls. Its EXPLAIN assertion merely checks that a result row exists. It does not exercise mobile rendering, deep pages, concurrent users, all filters, imports competing with reminders or production network latency.

## 5. Original requirements compared with current behavior

Status describes the current snapshot end to end, not the existence of a screen or route.

| Requirement area | Frontend | Backend / data | Overall gap |
|---|---|---|---|
| Real login/logout/profile/password | Demo behavior | Session/password endpoints exist | Integrate and fix session boot |
| Three roles and record scopes | Demo scope/persona controls | Central policy implemented | Complete live UI; fix secondary data/export paths |
| Leads CRUD, qualify/unqualify | Local state and validation | Broad transactional routes | Persistent UI actions, concurrency and full-field audit |
| Lead search/filter/sort/pagination | Local loaded-array filtering | Server pagination/filtering exists | Drive UI with server query/meta |
| Website capture | No website integration demonstrated | Public/webhook endpoint with round-robin | Connect actual website; decide submission security policy |
| Qualified lead conversion | Local conversion simulation | Transactional conversion exists | Real wizard, required custom fields, identity/history lifecycle |
| Contacts and merge | Local CRUD/merge | Transactional merge and identity model | Full editable fields, merge all histories/relations |
| Company account view | Related records in UI | Scoped nested reads | Complete account activity/custom fields/edit behavior |
| Tags and tag filtering | Partial | Some JSON tag predicates | Consistent UI/API/export support |
| Kanban and deal stages | Desktop HTML drag/drop, local actions | Closed-stage/loss checks exist | Real mutation/rollback and keyboard/touch alternative |
| Deal list filters | Owner/search primarily | More filter support exists | Expose stage/value/close-date filters end to end |
| Stage history | Local history and view | Database history table | All migration/update paths must preserve it |
| Activity timelines and mentions | Local logging, limited record picker | Scoped activities and mention outbox | Live mutations, complete edit/import events, dispatch reauthorization |
| Tasks / My Day | Helpful date/deadline helpers | Assignment checks, due times, reminder events | Integration, parent scope, rescheduling, version checks |
| Meetings | Fixed demo week | Create/list/outcome routes | Current calendar, parent policy, full workflow verification |
| File attachments up to 10 MB | Metadata-only simulation | Private bytes and authorized download implemented | Real upload/download UI and retention |
| Deactivation with reassignment | Local reassignment logic differs | Broad transaction and session revocation | Real UI, parent consistency, replacement reminders/history |
| Custom fields on forms/details/filters | Forms partial; filters incomplete | Typed EAV plus JSON cache | Complete edit/clear/filter/import synchronization |
| CSV/Excel import and mapping | Timer/sample job behavior | Real parser/job processor | Real UI and asynchronous robust processing |
| Duplicate skip/update/create-anyway | Demo summaries | Strict uniqueness blocks colliding create-anyway | Resolve contradictory client rules explicitly |
| Failed-row summary/download | Sample data | Real rows/files | Wire UI, recovery/progress and row correctness |
| Filtered CSV lists | Client loaded subset | Incomplete shared filter behavior | Match list predicates and current authorization |
| Dashboard role/date metrics | Some correct local metrics; fixed funnel | Real aggregate endpoint | Use real complete data consistently |
| Source/performance/targets/loss/forecast reports | Mostly hardcoded | New per-report endpoints plus flawed legacy overview | One reporting service; accurate live charts and CSV |
| Monthly target history | Updates current user object | Monthly target table/API exists | Integrate monthly editing and historical attribution |
| Soft deletion and 30-day restore | Demo trash/local actions | Admin routes and date checks | Live UI and combined identity/parent restore tests |
| Admin audit old/new values | Limited local logging | Read-only API, incomplete diffs/path coverage | Complete transactional audit |
| 100,000 fast leads | First 100 loaded in API mode | Benchmark passed on repeat | Browser pagination plus representative load verification |
| One command on fresh machine | Definitions present | Build/start/seed defects | Repair and prove in clean CI |
| GitHub/regular commits | Only two local commits observed | New work mostly untracked | Preserve and commit reviewed implementation; remote state not verified |
| Live internet link and demo video | Not established by this inspection | No deployment validated | Release/handoff deliverables remain to be demonstrated |

The original brief explicitly excludes invoicing and a quotation builder for this phase. The existing CPQ/quotation UI, elaborate marketing page, stakeholder chart and generic automation builder are extra scope. Preserve their code if desired, but do not prioritize them over required persistent CRM workflows. The quotation preview currently adds PDF metadata rather than generating a real PDF attachment.

## 6. Prioritized issue register

Priority meanings: **P0** blocks safe/reliable release; **P1** is required correctness or core functionality; **P2** improves robustness, usability or maintainability after the core path is reliable. These are work-order priorities, not vulnerability severity ratings.

| ID | Priority | Improvement | Evidence |
|---|---|---|---|
| SD-01 | P0 | Finish the real frontend/API integration | Source confirmed |
| SD-02 | P0 | Reauthorize every export download against current record access | Reproduced |
| SD-03 | P0 | Apply parent-record permissions to tasks and meetings throughout their lifecycle | Reproduced for tasks; source confirmed for related paths |
| SD-04 | P0 | Repair production builds, startup and fresh-machine deployment | Production start failure reproduced; container defects source confirmed |
| SD-05 | P0 | Prevent tests and seed commands from erasing an existing database | Source confirmed |
| SD-06 | P1 | Correct session bootstrapping and protected-page states | API response shape reproduced; UI behavior source confirmed |
| SD-07 | P1 | Replace the first-100-record cache with real server pagination and detail fetching | Source confirmed |
| SD-08 | P1 | Remove demonstration figures from live dashboards and reports | Source confirmed and inconsistent demo dashboard observed |
| SD-09 | P1 | Correct backend report calculations and aggregate scoping | Reproduced |
| SD-10 | P1 | Make background job ownership and side effects durable | Source confirmed |
| SD-11 | P1 | Treat email delivery as a real retryable operation | Source confirmed |
| SD-12 | P1 | Reschedule reminders after deactivation and task reopening | Deactivation gap reproduced; other paths source confirmed |
| SD-13 | P1 | Run large imports asynchronously with row-safe error handling | Source confirmed |
| SD-14 | P1 | Share list/report filters with CSV export generation | Source confirmed |
| SD-15 | P1 | Make edit endpoints save every supported field or reject it | Contact ignored edit reproduced; remaining endpoints source confirmed |
| SD-16 | P1 | Keep the identity registry synchronized with the complete person lifecycle | Cleared-phone defect reproduced; additional lifecycle risks source confirmed |
| SD-17 | P1 | Harden spreadsheet parsing and preserve column positions | CSV shift reproduced; parser/resource limitations source confirmed |
| SD-18 | P1 | Record complete transactional audit and timeline changes | Source confirmed |
| SD-19 | P1 | Require optimistic-concurrency tokens where stale edits must fail | Versionless overwrite reproduced |
| SD-20 | P1 | Use selected relationship IDs instead of seed IDs and invented defaults | Source confirmed |
| SD-21 | P1 | Complete custom-field editing, filtering and storage synchronization | Source confirmed |
| SD-22 | P1 | Apply normal deal-transition rules to pipeline administration | Source confirmed |
| SD-23 | P1 | Make money input, display and historical attribution consistent | Precision truncation reproduced; other discrepancies source confirmed |
| SD-24 | P1 | Separate production configuration from the local demo setup | Source confirmed |
| SD-25 | P1 | Protect canonical identities when deleting or restoring converted records | Verification gap / source-derived lifecycle risk |
| SD-26 | P2 | Replace the fixed November meeting week with a working calendar | Source confirmed |
| SD-27 | P2 | Standardize accessible dialogs, record links and keyboard workflows | Source confirmed |
| SD-28 | P2 | Reduce bundle size and broad context rerenders after correctness is fixed | Build size measured; structural causes source confirmed |
| SD-29 | P2 | Make the documentation describe the code that actually runs | Source confirmed |
| SD-30 | P2 | Add retention, recovery and backup verification for files and jobs | Source confirmed |
| SD-31 | P2 | Limit optional automation to supported, testable rules | Source confirmed |
| SD-32 | P2 | Reconcile demo exports, Git history and repository hygiene | Git and JSON inventory verified |
| SD-33 | P2 | Preserve the design while removing implementation-oriented product copy | Source confirmed with limited desktop/mobile visual review |
| SD-34 | P1 | Add end-to-end release checks that cover the actual user journey | Source confirmed |
| SD-35 | P1 | Update vulnerable frontend dependencies with an applicability review | npm vulnerability service result; exploitability not tested |

## 7. Detailed findings and acceptance criteria

### SD-01 | P0 | Finish the real frontend/API integration

**Evidence level:** Source confirmed.

The only frontend API calls are the 13 startup GETs in CRMProvider. The four action modules still mutate React arrays. Login looks up a local email; its password never reaches the server. Logout only changes a boolean. Profile password changes clear inputs and show success without changing a credential. API mode disables local persistence, so these apparent saves are especially misleading.

**Why it matters:** A salesperson can receive success feedback while the database remains unchanged; a reload can discard the work. The backend authentication middleware still protects API data: this finding is not evidence of a server-side authentication bypass.

**Recommended change:** Introduce a real session provider and typed feature API methods. Make mutations asynchronous, await server confirmation, update/invalidate cached data, and retain form inputs on failure. Put demo behavior behind an explicit demo adapter/build. Wire login, logout, password change, profile, every CRUD action, notifications, imports, files, targets, audit and trash.

**Acceptance check:** In API mode, create/edit/delete through the UI, reload, and verify the same result from another browser session and directly from the API. Reject incorrect passwords. Signing out must revoke the server session. Network failures must never produce a success message.

**Code references:** [src/state/crm/CRMProvider.tsx:157](</home/mehedi/Desktop/ selsCRM/src/state/crm/CRMProvider.tsx:157>); [src/state/crm/CRMProvider.tsx:289](</home/mehedi/Desktop/ selsCRM/src/state/crm/CRMProvider.tsx:289>); [src/state/crm/actions/leadContactCompanyActions.ts:59](</home/mehedi/Desktop/ selsCRM/src/state/crm/actions/leadContactCompanyActions.ts:59>); [src/state/crm/actions/adminActions.ts:185](</home/mehedi/Desktop/ selsCRM/src/state/crm/actions/adminActions.ts:185>); [src/features/profile/pages/ProfilePage.tsx:21](</home/mehedi/Desktop/ selsCRM/src/features/profile/pages/ProfilePage.tsx:21>)

### SD-02 | P0 | Reauthorize every export download against current record access

**Evidence level:** Reproduced.

Export downloads reuse stored CSV bytes unless the user role or team ID changed. Record ownership or team membership can change without either snapshot changing. In an isolated probe, an executive exported lead-2, an admin moved it to another team, direct access correctly became 404, but the old export still downloaded with that lead.

**Why it matters:** Former owners can retrieve customer data they are no longer permitted to access during the export lifetime.

**Recommended change:** Regenerate exports under current authorization on every download, or validate every artifact row against a durable permission revision that includes ownership and membership changes. Add private/no-store response caching controls.

**Acceptance check:** After a lead/deal reassignment, member move, managed-team change, role change, deactivation or deletion, an old export must contain only currently authorized rows or be invalidated.

**Code references:** [server/src/modules/imports/importsExportsRoutes.ts:1094](</home/mehedi/Desktop/ selsCRM/server/src/modules/imports/importsExportsRoutes.ts:1094>); [server/src/modules/imports/importsExportsRoutes.ts:1127](</home/mehedi/Desktop/ selsCRM/server/src/modules/imports/importsExportsRoutes.ts:1127>)

### SD-03 | P0 | Apply parent-record permissions to tasks and meetings throughout their lifecycle

**Evidence level:** Reproduced for tasks; source confirmed for related paths.

Task creation checks the parent and assignee, but task PATCH validates only assignment scope when moving an assignee. Task/meeting lists and My Day primarily filter the task assignee or meeting owner, not live parent access. Probes showed a task still returning Sadia Rahman as its parent after that lead became inaccessible, and a manager assigning a task linked to u-3's lead to executive u-2 through PATCH.

**Why it matters:** Task titles, descriptions and parent titles can disclose records outside the recipient's permission scope. Creating a meeting for another owner also lacks the equivalent assignee-parent check used on task creation.

**Recommended change:** Centralize a policy for viewing and mutating parent-linked work. Apply it to create, update, list, My Day, outcome logging, reminders and reassignment. Decide whether moved records transfer tasks, detach confidential context, or make work inaccessible.

**Acceptance check:** Test both initial assignment and later ownership changes. Users unable to open a parent must not receive its confidential title/context through tasks, meetings, dashboard, notifications or reminders.

**Code references:** [server/src/modules/activities/dailyWorkRoutes.ts:456](</home/mehedi/Desktop/ selsCRM/server/src/modules/activities/dailyWorkRoutes.ts:456>); [server/src/modules/activities/dailyWorkRoutes.ts:649](</home/mehedi/Desktop/ selsCRM/server/src/modules/activities/dailyWorkRoutes.ts:649>); [server/src/modules/activities/dailyWorkRoutes.ts:866](</home/mehedi/Desktop/ selsCRM/server/src/modules/activities/dailyWorkRoutes.ts:866>); [server/src/modules/activities/dailyWorkRoutes.ts:888](</home/mehedi/Desktop/ selsCRM/server/src/modules/activities/dailyWorkRoutes.ts:888>); [server/src/modules/activities/dailyWorkRoutes.ts:1051](</home/mehedi/Desktop/ selsCRM/server/src/modules/activities/dailyWorkRoutes.ts:1051>)

### SD-04 | P0 | Repair production builds, startup and fresh-machine deployment

**Evidence level:** Production start failure reproduced; container defects source confirmed.

The backend build emits dist/server.js because rootDir is src, while package scripts, Docker CMD and worker command use dist/src/*.js. npm start reproduced MODULE_NOT_FOUND after a successful build. The backend Dockerfile copies tsconfig.json but omits tsconfig.build.json, which its build command requires. Production auto-seeding imports a TypeScript seed excluded from the build; that seed also depends on frontend source outside the backend Docker context.

**Why it matters:** The documented one-command deployment cannot currently be relied on. A passing TypeScript build is insufficient evidence of a runnable image.

**Recommended change:** Choose one output layout; fix all start commands; copy the build configuration; package a dedicated seed/migration entry point and its data. Separate migrations and optional demo seeding from application boot. Test image build, empty-volume first boot and restart with retained data.

**Acceptance check:** On a clean machine/CI runner, docker compose up --build must start web, API and worker; login and a persisted lead save must work; restart must retain data. npm start and start:worker must run after the production build.

**Code references:** [server/tsconfig.build.json:4](</home/mehedi/Desktop/ selsCRM/server/tsconfig.build.json:4>); [server/package.json:12](</home/mehedi/Desktop/ selsCRM/server/package.json:12>); [server/Dockerfile:5](</home/mehedi/Desktop/ selsCRM/server/Dockerfile:5>); [server/src/server.ts:9](</home/mehedi/Desktop/ selsCRM/server/src/server.ts:9>); [docker-compose.yml:110](</home/mehedi/Desktop/ selsCRM/docker-compose.yml:110>)

### SD-05 | P0 | Prevent tests and seed commands from erasing an existing database

**Evidence level:** Source confirmed.

Both backend test suites invoke seedDatabase against the configured database. That function disables foreign-key checks and truncates the application tables. The performance after-hook also reseeds. There is no enforced test-only database-name or production guard. README presents npm test as a verification command against the normal local setup.

**Why it matters:** Following the current instructions against a populated database can erase CRM records. This inspection avoided that by using separate temporary databases.

**Recommended change:** Require an explicit test environment and a restricted test database name; provision isolated databases automatically; make destructive reseeding an explicit development-only command. Never point test credentials at operational data. Document backup and restore before any intentional reset.

**Acceptance check:** Tests and seed/reset operations must refuse to run against the ordinary salesdesk_crm database and any production environment unless an explicit, narrowly scoped reset workflow is used.

**Code references:** [server/prisma/seed.ts:89](</home/mehedi/Desktop/ selsCRM/server/prisma/seed.ts:89>); [server/tests/integration/acceptance.test.ts:47](</home/mehedi/Desktop/ selsCRM/server/tests/integration/acceptance.test.ts:47>); [server/tests/performance/leads100k.test.ts:14](</home/mehedi/Desktop/ selsCRM/server/tests/performance/leads100k.test.ts:14>); [README.md:55](</home/mehedi/Desktop/ selsCRM/README.md:55>)

### SD-06 | P1 | Correct session bootstrapping and protected-page states

**Evidence level:** API response shape reproduced; UI behavior source confirmed.

GET /auth/me returns data.user plus CSRF/time information; CRMProvider assigns the entire data object to currentUser. The generic User annotation does not validate runtime JSON. Authentication starts as true, startup failures only show a toast, and AppShell/AppRouter do not enforce isAuthenticated. setAuthTokens is imported but unused. Persona/reset controls are always passed to the shell.

**Why it matters:** A real authenticated response has the wrong shape for UI consumers. Unauthenticated users can enter a misleading application shell, and live pages can show a cached demo persona. Seeded pipelines remain available when API pipelines are empty.

**Recommended change:** Use explicit loading/authenticated/unauthenticated/error session states, validate/unwrap the response, install CSRF tokens, protect routes and clear user-specific state on expiry/logout. Hide demo controls in live mode. Load feature data only after session resolution.

**Acceptance check:** Refresh with a valid cookie, expired cookie and no cookie; verify the correct user and CSRF handling. No protected content may render before session resolution, and 401 must redirect to login without stale records.

**Code references:** [src/state/crm/CRMProvider.tsx:65](</home/mehedi/Desktop/ selsCRM/src/state/crm/CRMProvider.tsx:65>); [src/state/crm/CRMProvider.tsx:178](</home/mehedi/Desktop/ selsCRM/src/state/crm/CRMProvider.tsx:178>); [src/state/crm/CRMProvider.tsx:193](</home/mehedi/Desktop/ selsCRM/src/state/crm/CRMProvider.tsx:193>); [src/app/AppRouter.tsx:41](</home/mehedi/Desktop/ selsCRM/src/app/AppRouter.tsx:41>); [src/layouts/app-shell/AppShell.tsx:100](</home/mehedi/Desktop/ selsCRM/src/layouts/app-shell/AppShell.tsx:100>); [server/src/modules/auth/authRoutes.ts:164](</home/mehedi/Desktop/ selsCRM/server/src/modules/auth/authRoutes.ts:164>)

### SD-07 | P1 | Replace the first-100-record cache with real server pagination and detail fetching

**Evidence level:** Source confirmed.

Startup requests only the first 100 leads, contacts, companies and deals, ignores pagination metadata, and then filters/pages/searches those arrays locally. Detail pages search those arrays instead of fetching by ID. LeadDetailPage also dereferences users[0].id when there is no loaded lead/user, before its not-found guard.

**Why it matters:** Records beyond the first page disappear from lists, search, detail URLs and client exports. Counts and dashboard totals can represent only a small subset. A cold lead-detail page can crash while data is loading.

**Recommended change:** Drive list requests from URL/query state; use server totals, sorting and all filters. Fetch each detail record independently. Add loading/error/404 boundaries and remove unsafe empty-array assumptions. Paginate tasks, meetings, activities and notification history as they grow.

**Acceptance check:** With more than 100 visible records, search for record 101+, navigate directly to it after a refresh, and export the entire filtered result. Repeat with slow requests, an empty database and an inaccessible ID.

**Code references:** [src/state/crm/CRMProvider.tsx:182](</home/mehedi/Desktop/ selsCRM/src/state/crm/CRMProvider.tsx:182>); [src/features/leads/hooks/useLeadList.ts:59](</home/mehedi/Desktop/ selsCRM/src/features/leads/hooks/useLeadList.ts:59>); [src/features/leads/pages/LeadDetailPage.tsx:65](</home/mehedi/Desktop/ selsCRM/src/features/leads/pages/LeadDetailPage.tsx:65>); [src/features/leads/pages/LeadDetailPage.tsx:88](</home/mehedi/Desktop/ selsCRM/src/features/leads/pages/LeadDetailPage.tsx:88>)

### SD-08 | P1 | Remove demonstration figures from live dashboards and reports

**Evidence level:** Source confirmed and inconsistent demo dashboard observed.

ReportsPage uses static stageBars, sourceSegments, KPI values, loss rows and forecast rows. Its date selector changes a label, not report queries. Dashboard defaults to a fixed Design Board funnel while other KPI cards calculate from state; the reviewed screen showed 14 open deals in the KPI and 37 in the funnel. Live Kanban funnel grouping is tied to seed stage IDs.

**Why it matters:** Managers can make decisions using internally inconsistent figures and export sample data as if it were a real report.

**Recommended change:** Use the reporting endpoints consistently in API mode. Keep the existing SVG appearance while supplying real configured stages and exact decimal values. Confine Design Board content to an unmistakable demo-only context.

**Acceptance check:** Create a known deal and change its stage/value/date. Dashboard, each report, drill-down and CSV must reconcile under the same role, pipeline and period. Zero-data views must show zero.

**Code references:** [src/features/reports/pages/ReportsPage.tsx:20](</home/mehedi/Desktop/ selsCRM/src/features/reports/pages/ReportsPage.tsx:20>); [src/features/reports/pages/ReportsPage.tsx:40](</home/mehedi/Desktop/ selsCRM/src/features/reports/pages/ReportsPage.tsx:40>); [src/features/dashboard/pages/DashboardPage.tsx:41](</home/mehedi/Desktop/ selsCRM/src/features/dashboard/pages/DashboardPage.tsx:41>)

### SD-09 | P1 | Correct backend report calculations and aggregate scoping

**Evidence level:** Reproduced.

The legacy GET /reports counts conversions using status=Converted, although lead status is an enum without that value. Its rep/team queries left-join won stages but still count/sum all joined deals. Its activity summary reads all activities without role scope. Probes found 1 converted lead reported as 0, 2 actual won deals reported as 18, and identical global activity summaries for admin and executive.

**Why it matters:** The API can produce wrong management totals and reveal aggregates outside the caller's allowed data. The newer per-report endpoints have different calculations, increasing drift.

**Recommended change:** Use one reporting service for overview/detail/export. Count converted_at, constrain the deals actually aggregated, scope activity aggregates through authorized parents, and define period/pipeline filters consistently. Add exact fixture reconciliation tests.

**Acceptance check:** For a fixture with known conversions, open/won/lost deals and hidden-team activities, every report must match independently calculated expected totals and expose only authorized aggregates.

**Code references:** [server/src/modules/dashboard/dashboardReportsSearchRoutes.ts:405](</home/mehedi/Desktop/ selsCRM/server/src/modules/dashboard/dashboardReportsSearchRoutes.ts:405>); [server/src/modules/dashboard/dashboardReportsSearchRoutes.ts:467](</home/mehedi/Desktop/ selsCRM/server/src/modules/dashboard/dashboardReportsSearchRoutes.ts:467>); [server/src/modules/dashboard/dashboardReportsSearchRoutes.ts:490](</home/mehedi/Desktop/ selsCRM/server/src/modules/dashboard/dashboardReportsSearchRoutes.ts:490>); [server/src/modules/dashboard/dashboardReportsSearchRoutes.ts:574](</home/mehedi/Desktop/ selsCRM/server/src/modules/dashboard/dashboardReportsSearchRoutes.ts:574>)

### SD-10 | P1 | Make background job ownership and side effects durable

**Evidence level:** Source confirmed.

The API polls the outbox every three seconds and the separate worker also drains it. Both select pending rows without an atomic claim, lock or lease. Some side effects use deduplication, but proposal automation writes a completed execution marker before inserting its task outside a shared transaction. Import processing can also be invoked inline and by a worker.

**Why it matters:** Multiple processes can process the same event, and a crash between the marker and side effect can permanently lose work. Long imports share the same drain path as time-sensitive reminders.

**Recommended change:** Use a single supported queue strategy: MySQL claim/lease with recovery, or a properly integrated queue fed by the outbox. Make each business side effect and its completion/deduplication marker atomic. Separate import work from reminder scheduling and expose failed/retryable jobs.

**Acceptance check:** Run two workers, interrupt one after claim and after a side-effect marker, restart, and verify each expected task/notification appears once with no permanently stranded event.

**Code references:** [server/src/server.ts:35](</home/mehedi/Desktop/ selsCRM/server/src/server.ts:35>); [server/src/jobs/outboxAndWorkerProcessor.ts:306](</home/mehedi/Desktop/ selsCRM/server/src/jobs/outboxAndWorkerProcessor.ts:306>); [server/src/jobs/outboxAndWorkerProcessor.ts:377](</home/mehedi/Desktop/ selsCRM/server/src/jobs/outboxAndWorkerProcessor.ts:377>); [server/src/modules/imports/importsExportsRoutes.ts:777](</home/mehedi/Desktop/ selsCRM/server/src/modules/imports/importsExportsRoutes.ts:777>)

### SD-11 | P1 | Treat email delivery as a real retryable operation

**Evidence level:** Source confirmed.

sendTransactionalEmail inserts a captured_emails deduplication record before attempting SMTP, catches SMTP failures, and still returns sent:true. Future attempts skip on that record. The worker then records the email reminder as sent. The transport is configured for a local catcher with ignoreTLS:true and no production authentication settings.

**Why it matters:** A failed reminder email can be permanently reported as delivered. Test-mode capture verifies recording, not real delivery.

**Recommended change:** Keep the mail catcher adapter for development. Implement a production transport with TLS/authentication, pending/sent/failed states and retry policy. Commit delivery success only after provider acceptance; preserve a separate diagnostic capture if useful.

**Acceptance check:** Make SMTP unavailable, run a reminder, restore SMTP and retry. The message must remain pending/failed until accepted, then become sent without duplicate deliveries. Verify a real staging mailbox.

**Code references:** [server/src/integrations/emailAdapter.ts:14](</home/mehedi/Desktop/ selsCRM/server/src/integrations/emailAdapter.ts:14>); [server/src/integrations/emailAdapter.ts:35](</home/mehedi/Desktop/ selsCRM/server/src/integrations/emailAdapter.ts:35>); [server/src/jobs/outboxAndWorkerProcessor.ts:142](</home/mehedi/Desktop/ selsCRM/server/src/jobs/outboxAndWorkerProcessor.ts:142>)

### SD-12 | P1 | Reschedule reminders after deactivation and task reopening

**Evidence level:** Deactivation gap reproduced; other paths source confirmed.

User deactivation reassigns unfinished tasks and increments schedule_version, invalidating old reminder payloads, but does not enqueue replacement reminders. A probe reassigned 2 tasks while reminder event count remained 3 before and after. The toggle endpoint also increments schedule_version when reopening a task without scheduling a new reminder. Automated proposal tasks are inserted directly without scheduling a reminder.

**Why it matters:** Operational tasks can silently lose their reminders after normal user-management or task workflows.

**Recommended change:** Route all task creation/rescheduling/reassignment/reopening through one transactional scheduling service. Revalidate parent access for the new assignee and enqueue the current schedule version.

**Acceptance check:** For each task lifecycle transition, assert that the current active schedule has one reminder, obsolete versions do not deliver, and a replacement owner receives the reminder.

**Code references:** [server/src/modules/users/usersTeamsRoutes.ts:438](</home/mehedi/Desktop/ selsCRM/server/src/modules/users/usersTeamsRoutes.ts:438>); [server/src/modules/activities/dailyWorkRoutes.ts:785](</home/mehedi/Desktop/ selsCRM/server/src/modules/activities/dailyWorkRoutes.ts:785>); [server/src/jobs/outboxAndWorkerProcessor.ts:338](</home/mehedi/Desktop/ selsCRM/server/src/jobs/outboxAndWorkerProcessor.ts:338>)

### SD-13 | P1 | Run large imports asynchronously with row-safe error handling

**Evidence level:** Source confirmed.

POST /imports processes the job inline unless async=true is explicitly supplied; this is not limited to small batches despite the comment. A queued outbox event can compete with that inline call. Many validation failures are recorded per row, but unexpected database errors escape the row loop, leaving later rows unprocessed. The initiator authorization context is loaded once for the whole job.

**Why it matters:** A 10,000-row request can remain open for a long time, interfere with reminder work and fail without a clear final result. Permission changes during a long-running job need an explicit policy.

**Recommended change:** Persist job and queue event in one transaction, return 202 with a job ID, claim the job once, process bounded batches and update progress. Catch/record expected row errors, distinguish retryable infrastructure failures, and revalidate authorization at appropriate batch boundaries.

**Acceptance check:** Import 10,000 mixed rows; the request should return promptly, progress should advance, all counts should reconcile, and retry/restart must not duplicate records or silently abandon later rows.

**Code references:** [server/src/modules/imports/importsExportsRoutes.ts:151](</home/mehedi/Desktop/ selsCRM/server/src/modules/imports/importsExportsRoutes.ts:151>); [server/src/modules/imports/importsExportsRoutes.ts:278](</home/mehedi/Desktop/ selsCRM/server/src/modules/imports/importsExportsRoutes.ts:278>); [server/src/modules/imports/importsExportsRoutes.ts:774](</home/mehedi/Desktop/ selsCRM/server/src/modules/imports/importsExportsRoutes.ts:774>)

### SD-14 | P1 | Share list/report filters with CSV export generation

**Evidence level:** Source confirmed.

Lead exports apply status/source/owner/search but omit date, tag, custom-field, converted-state and sort behavior. Contact/company exports ignore their list filters; deal exports primarily honor pipelineId. The server supports four entity export types, not report export types. Frontend exports bypass this server implementation and can export only the loaded subset.

**Why it matters:** The downloaded file may contain a different set of records from the filtered view, and the requirement to export every report is not implemented end to end.

**Recommended change:** Use shared validated filter DTOs/query builders for list, count and export. Add report CSV generation using the same reporting service. Support large exports as jobs and preserve decimal strings and safe spreadsheet cells.

**Acceptance check:** For each entity and report, compare exported IDs/counts/totals with the complete filtered authorized query, including dates, tags, custom fields, owner, pipeline, stage, value and close-date range.

**Code references:** [server/src/modules/imports/importsExportsRoutes.ts:855](</home/mehedi/Desktop/ selsCRM/server/src/modules/imports/importsExportsRoutes.ts:855>); [server/src/modules/imports/importsExportsRoutes.ts:935](</home/mehedi/Desktop/ selsCRM/server/src/modules/imports/importsExportsRoutes.ts:935>); [server/src/modules/imports/importsExportsRoutes.ts:990](</home/mehedi/Desktop/ selsCRM/server/src/modules/imports/importsExportsRoutes.ts:990>); [src/shared/utils/formatters.ts:100](</home/mehedi/Desktop/ selsCRM/src/shared/utils/formatters.ts:100>)

### SD-15 | P1 | Make edit endpoints save every supported field or reject it

**Evidence level:** Contact ignored edit reproduced; remaining endpoints source confirmed.

Contact PATCH saves a narrow set of fields and ignores notes, customFields, companyId and ownership. Company PATCH saves name/industry/website/address but ignores many other fields shown in the domain/form model. Deal update accepts notes but its UPDATE does not include notes. An isolated contact edit returned 200 while notes remained before after submitting after.

**Why it matters:** Users can receive successful responses for changes that were discarded. Relationship labels and IDs can drift apart.

**Recommended change:** Define explicit create/update schemas per entity; implement each supported field, validate relationships/assignment/custom fields, and reject unsupported keys. Return the freshly persisted complete DTO.

**Acceptance check:** Use field-by-field create/edit/read-back tests, including clearing optional values, notes, company/contact relationships, owner changes and custom fields. No accepted field may be silently ignored.

**Code references:** [server/src/modules/contacts/contactsCompaniesRoutes.ts:314](</home/mehedi/Desktop/ selsCRM/server/src/modules/contacts/contactsCompaniesRoutes.ts:314>); [server/src/modules/contacts/contactsCompaniesRoutes.ts:902](</home/mehedi/Desktop/ selsCRM/server/src/modules/contacts/contactsCompaniesRoutes.ts:902>); [server/src/modules/deals/pipelinesDealsRoutes.ts:843](</home/mehedi/Desktop/ selsCRM/server/src/modules/deals/pipelinesDealsRoutes.ts:843>); [server/src/modules/deals/pipelinesDealsRoutes.ts:1028](</home/mehedi/Desktop/ selsCRM/server/src/modules/deals/pipelinesDealsRoutes.ts:1028>)

### SD-16 | P1 | Keep the identity registry synchronized with the complete person lifecycle

**Evidence level:** Cleared-phone defect reproduced; additional lifecycle risks source confirmed.

Clearing a contact phone while retaining email leaves its old PHONE registry row behind; the probe found one retained row after phone became empty. Editing identities on a converted lead can update registry pointers for its linked contact without updating that contact's displayed phone/email. Merge code does not visibly repoint meetings or merge custom fields despite its broader comment.

**Why it matters:** Duplicate checks can reserve an identity no current record displays, or stop agreeing with the actual contact. Merged histories and parent associations may be incomplete.

**Recommended change:** Specify identity ownership after conversion/merge, remove obsolete optional identities, and make all related updates transactional. Treat converted-lead identity edits as either prohibited or updates to the canonical contact. Include meetings, custom fields and aliases in merge tests.

**Acceptance check:** Create, clear, replace, convert, merge, soft-delete, restore and purge identities; at every step verify displayed values, registry ownership, duplicate behavior and retained history.

**Code references:** [server/src/utils/identity.ts:277](</home/mehedi/Desktop/ selsCRM/server/src/utils/identity.ts:277>); [server/src/modules/contacts/contactsCompaniesRoutes.ts:355](</home/mehedi/Desktop/ selsCRM/server/src/modules/contacts/contactsCompaniesRoutes.ts:355>); [server/src/modules/leads/leadsRoutes.ts:604](</home/mehedi/Desktop/ selsCRM/server/src/modules/leads/leadsRoutes.ts:604>); [server/src/modules/contacts/contactsCompaniesRoutes.ts:424](</home/mehedi/Desktop/ selsCRM/server/src/modules/contacts/contactsCompaniesRoutes.ts:424>)

### SD-17 | P1 | Harden spreadsheet parsing and preserve column positions

**Evidence level:** CSV shift reproduced; parser/resource limitations source confirmed.

The CSV parser removes empty headers before mapping values by their new index. Name,,Email with Alice,ignored,alice@example.invalid became Email=ignored in a probe. Duplicate headers overwrite keys. XLSX uses custom ZIP/XML parsing and synchronous inflateRawSync without decompressed-byte limits; the row limit is checked after parsing. Binary OLE/BIFF XLS is explicitly rejected, despite broad XLS support claims.

**Why it matters:** Valid-looking imports can corrupt field mapping; malformed or highly compressed workbooks can consume excessive memory/CPU. The XLSX tests use a workbook builder from the same parser module, so interoperability coverage is weak.

**Recommended change:** Preserve original column indices; reject ambiguous/duplicate headers or require mapping. Use a maintained, appropriately licensed spreadsheet parser with bounded archive expansion and real Excel/LibreOffice fixtures. State supported formats precisely and enforce row/column/byte limits during parsing.

**Acceptance check:** Cover empty/duplicate headers, BOM, quoted newlines, malformed CSV, sparse cells, shared strings, dates/numeric phone cells, ZIP data descriptors, large compression ratios and unsupported legacy XLS. Fail safely without shifted values.

**Code references:** [server/src/integrations/spreadsheetParser.ts:16](</home/mehedi/Desktop/ selsCRM/server/src/integrations/spreadsheetParser.ts:16>); [server/src/integrations/spreadsheetParser.ts:40](</home/mehedi/Desktop/ selsCRM/server/src/integrations/spreadsheetParser.ts:40>); [server/src/integrations/spreadsheetParser.ts:123](</home/mehedi/Desktop/ selsCRM/server/src/integrations/spreadsheetParser.ts:123>); [server/src/integrations/spreadsheetParser.ts:321](</home/mehedi/Desktop/ selsCRM/server/src/integrations/spreadsheetParser.ts:321>)

### SD-18 | P1 | Record complete transactional audit and timeline changes

**Evidence level:** Source confirmed.

Several edits log only the old/new name or status, even when phone, budget, notes and ownership changed. Task update/toggle/delete and meeting creation/outcome do not consistently write audit events. Import row creates/updates omit the usual audit/timeline services. Some configuration/profile/file mutations write data and audit separately. Audit read-only endpoints do not make the database tamper-proof.

**Why it matters:** The client requirement to reconstruct who changed what, including old/new values, is only partly met. An audit failure can occur after a nontransactional business change has committed.

**Recommended change:** Write structured field diffs with the mutation in the same transaction. Use shared domain services for UI, imports, deactivation and automation. Distinguish the customer timeline from admin audit, while making both complete for their defined events. Restrict database privileges if stronger append-only protection is required.

**Acceptance check:** Every required create/edit/reassign/delete/restore path must have the expected actor, instant and old/new fields, with no password/session secrets. Force an audit insert failure and verify the associated mutation rolls back.

**Code references:** [server/src/core/auditOutbox.ts:30](</home/mehedi/Desktop/ selsCRM/server/src/core/auditOutbox.ts:30>); [server/src/modules/leads/leadsRoutes.ts:659](</home/mehedi/Desktop/ selsCRM/server/src/modules/leads/leadsRoutes.ts:659>); [server/src/modules/activities/dailyWorkRoutes.ts:649](</home/mehedi/Desktop/ selsCRM/server/src/modules/activities/dailyWorkRoutes.ts:649>); [server/src/modules/imports/importsExportsRoutes.ts:391](</home/mehedi/Desktop/ selsCRM/server/src/modules/imports/importsExportsRoutes.ts:391>)

### SD-19 | P1 | Require optimistic-concurrency tokens where stale edits must fail

**Evidence level:** Versionless overwrite reproduced.

Many endpoints check version only when supplied; task PATCH ignores it. Row locking serializes writes but does not detect that a second browser edited an old version if the client omits its version. Two versionless lead edits both returned 200 in the probe. Dedicated lead reassignment also permits omission.

**Why it matters:** The documented guarantee that one simultaneous/stale reassignment wins and the other receives a conflict depends on an optional client behavior.

**Recommended change:** Require a valid version or If-Match token on relevant mutations, compare it atomically, and return a structured 409 with refresh/review guidance. Treat idempotency keys separately from concurrency tokens.

**Acceptance check:** Two clients reading the same version must produce one successful competing reassignment and one 409. Missing/invalid versions must be rejected. Cover tasks, deals, users, teams, targets and stage configuration as appropriate.

**Code references:** [server/src/modules/leads/leadsRoutes.ts:499](</home/mehedi/Desktop/ selsCRM/server/src/modules/leads/leadsRoutes.ts:499>); [server/src/modules/leads/leadsRoutes.ts:693](</home/mehedi/Desktop/ selsCRM/server/src/modules/leads/leadsRoutes.ts:693>); [server/src/modules/activities/dailyWorkRoutes.ts:649](</home/mehedi/Desktop/ selsCRM/server/src/modules/activities/dailyWorkRoutes.ts:649>); [server/src/modules/deals/pipelinesDealsRoutes.ts:876](</home/mehedi/Desktop/ selsCRM/server/src/modules/deals/pipelinesDealsRoutes.ts:876>)

### SD-20 | P1 | Use selected relationship IDs instead of seed IDs and invented defaults

**Evidence level:** Source confirmed.

DealFormModal submits companyId=comp-1 and contactId=cnt-1 regardless of the entered names. Activity creation falls back to lead-1/Tanvir Hasan, and local meeting-outcome logging falls back to comp-1 when no related record was selected. Local lead conversion also invents IDs/default values and can create relationships to entities it did not create.

**Why it matters:** New records and activity history can attach to the wrong customer. API integration alone will not repair these form payloads.

**Recommended change:** Use authorized entity pickers storing stable IDs. Fetch/select real related records, enforce company/contact consistency and allow truly optional relationships. Remove fabricated business defaults from live mode.

**Acceptance check:** Create a deal for the second and third company/contact, then read it back and inspect both account pages. Logging an unlinked activity/meeting must never attach it to a seeded customer.

**Code references:** [src/features/deals/components/DealFormModal.tsx:64](</home/mehedi/Desktop/ selsCRM/src/features/deals/components/DealFormModal.tsx:64>); [src/features/activities/components/LogActivityModal.tsx:59](</home/mehedi/Desktop/ selsCRM/src/features/activities/components/LogActivityModal.tsx:59>); [src/state/crm/actions/taskMeetingActivityActions.ts:100](</home/mehedi/Desktop/ selsCRM/src/state/crm/actions/taskMeetingActivityActions.ts:100>); [src/state/crm/actions/leadContactCompanyActions.ts:227](</home/mehedi/Desktop/ selsCRM/src/state/crm/actions/leadContactCompanyActions.ts:227>)

### SD-21 | P1 | Complete custom-field editing, filtering and storage synchronization

**Evidence level:** Source confirmed.

Lead list API has custom-field predicates, but equivalent list filtering is incomplete across contacts/companies/deals and the frontend lead filter model has no dynamic custom fields. Contact/company edits ignore customFields. Import duplicate updates write typed custom_field_values without updating the record's custom_fields_json cache. Optional blank values are generally omitted by normalization, making clearing existing values ambiguous.

**Why it matters:** A field may show one value in a detail response while filtering uses another, or be impossible to clear/search through the UI.

**Recommended change:** Create one validated field-value service with explicit set/clear semantics; update JSON cache and typed rows atomically; support all required entity filters. Validate changes to definitions and avoid reusing an archived key with an incompatible type without migration.

**Acceptance check:** For each of five field types on four entities, test create/edit/clear/filter/import/export/archive. Verify 0 and false survive and required-field policy is consistent for older records and conversion.

**Code references:** [server/src/modules/custom-fields/customFieldsService.ts:64](</home/mehedi/Desktop/ selsCRM/server/src/modules/custom-fields/customFieldsService.ts:64>); [server/src/modules/custom-fields/customFieldsService.ts:142](</home/mehedi/Desktop/ selsCRM/server/src/modules/custom-fields/customFieldsService.ts:142>); [server/src/modules/imports/importsExportsRoutes.ts:391](</home/mehedi/Desktop/ selsCRM/server/src/modules/imports/importsExportsRoutes.ts:391>); [src/features/leads/model/leadFilters.ts:8](</home/mehedi/Desktop/ selsCRM/src/features/leads/model/leadFilters.ts:8>)

### SD-22 | P1 | Apply normal deal-transition rules to pipeline administration

**Evidence level:** Source confirmed.

The stage editor can migrate deals with a direct UPDATE of stage_id, bypassing loss reasons, closed snapshots, stage history and automation. It can also change an in-use stage's isWon/isLost semantics without reconciling deals. Stage upserts trust supplied globally unique IDs without first proving they belong to the edited pipeline. Removing stages considers active deal counts while soft-deleted deals still retain foreign keys.

**Why it matters:** An admin configuration change can alter reported revenue/status without the same history and validation as a normal move, or fail unexpectedly on retained records.

**Recommended change:** Validate pipeline ownership of every stage ID, define safe stage-semantic changes, and use the deal-transition service for migrations. Account for trashed deals and restore behavior. Require configuration versions and audit the migration.

**Acceptance check:** Test open-to-lost migration, won-to-open migration, stage reclassification, foreign-pipeline IDs, reorder, new migration targets and deleted deals. Verify history, snapshots, reasons and reminders/automation remain consistent.

**Code references:** [server/src/modules/deals/pipelinesDealsRoutes.ts:249](</home/mehedi/Desktop/ selsCRM/server/src/modules/deals/pipelinesDealsRoutes.ts:249>); [server/src/modules/deals/pipelinesDealsRoutes.ts:297](</home/mehedi/Desktop/ selsCRM/server/src/modules/deals/pipelinesDealsRoutes.ts:297>); [server/src/modules/deals/pipelinesDealsRoutes.ts:353](</home/mehedi/Desktop/ selsCRM/server/src/modules/deals/pipelinesDealsRoutes.ts:353>)

### SD-23 | P1 | Make money input, display and historical attribution consistent

**Evidence level:** Precision truncation reproduced; other discrepancies source confirmed.

MySQL DECIMAL and BigInt paisa helpers are good foundations. However, normalizeDecimalString accepts up to four fractional digits and truncates to two: 1.9999 became 1.99. The frontend formatter rounds to whole taka, hiding paisa. DTOs also expose Number values alongside exact strings. Historical performance excludes deactivated users in some reports, while dashboard team grouping can use current rather than closed team attribution.

**Why it matters:** Entered amounts can silently change, fractional values can disappear visually, and historical totals can move or vanish after personnel changes.

**Recommended change:** Choose and document a two-decimal input policy: reject excess precision or apply explicit agreed rounding. Use decimal strings for transport/calculation and show paisa in record/financial views. Use closed_owner_id/closed_team_id/closed_value_bdt consistently for historical measures, including inactive users.

**Acceptance check:** Verify 0.01, 1.9999, large DECIMAL limits and weighted forecasts. Move/deactivate an owner after closing a deal and confirm historical revenue remains attributed according to the agreed policy.

**Code references:** [server/src/utils/datesAndMoney.ts:175](</home/mehedi/Desktop/ selsCRM/server/src/utils/datesAndMoney.ts:175>); [src/shared/utils/formatters.ts:13](</home/mehedi/Desktop/ selsCRM/src/shared/utils/formatters.ts:13>); [server/src/modules/dashboard/dashboardReportsSearchRoutes.ts:248](</home/mehedi/Desktop/ selsCRM/server/src/modules/dashboard/dashboardReportsSearchRoutes.ts:248>); [server/src/modules/dashboard/dashboardReportsSearchRoutes.ts:848](</home/mehedi/Desktop/ selsCRM/server/src/modules/dashboard/dashboardReportsSearchRoutes.ts:848>)

### SD-24 | P1 | Separate production configuration from the local demo setup

**Evidence level:** Source confirmed.

Compose uses development NODE_ENV, public host port mappings and example credentials. The frontend API URL is compiled as localhost:4001, which refers to each visitor's own computer on a remote deployment. No custom Nginx SPA fallback/reverse-proxy configuration is copied. Env validation allows root/empty database credentials and default webhook secrets in production. User creation silently chooses a known password when one is missing or too short.

**Why it matters:** The local stack is not a production deployment profile. Remote browsers can fail to reach the API, deep-link refreshes can 404, and predictable defaults can survive accidentally.

**Recommended change:** Create a production profile with HTTPS and a same-origin /api reverse proxy, SPA fallback, production cookies, explicit trusted origins/proxy settings, private DB/Redis ports and required secrets. Require user password/invitation input rather than a silent fallback.

**Acceptance check:** From a different computer, open and refresh /leads/:id, log in, save, upload/download and log out over HTTPS. Production startup must refuse missing/default secrets and invalid deployment configuration.

**Code references:** [docker-compose.yml:76](</home/mehedi/Desktop/ selsCRM/docker-compose.yml:76>); [docker-compose.yml:117](</home/mehedi/Desktop/ selsCRM/docker-compose.yml:117>); [Dockerfile.web:7](</home/mehedi/Desktop/ selsCRM/Dockerfile.web:7>); [server/src/config/env.ts:7](</home/mehedi/Desktop/ selsCRM/server/src/config/env.ts:7>); [server/src/modules/users/usersTeamsRoutes.ts:113](</home/mehedi/Desktop/ selsCRM/server/src/modules/users/usersTeamsRoutes.ts:113>); [server/src/app.ts:27](</home/mehedi/Desktop/ selsCRM/server/src/app.ts:27>)

### SD-25 | P1 | Protect canonical identities when deleting or restoring converted records

**Evidence level:** Verification gap / source-derived lifecycle risk.

Soft-delete endpoints and restore/purge services interact with canonical_persons and identity_registry, while converted leads retain references to active contacts. Restore allocates identities from the historical lead values. The same canonical person can therefore be touched through both a historical lead and its active contact. Existing tests cover selected trash/conversion cases, not the complete combined lifecycle.

**Why it matters:** A future fix to one path can release, reserve or overwrite identities still needed by another active entity. This is a targeted verification requirement rather than a claim that every such path is currently broken.

**Recommended change:** Define invariants for active identity ownership, historical converted leads, trash reservations and merge aliases. Enforce them inside shared transaction services and add a lifecycle matrix before modifying deletion logic.

**Acceptance check:** Convert a lead, edit its contact identities, delete/restore/purge the historical lead, delete/restore/purge the contact and merge contacts in different orders. Assert no active identity is released or reassigned incorrectly.

**Code references:** [server/src/modules/leads/leadsRoutes.ts:1348](</home/mehedi/Desktop/ selsCRM/server/src/modules/leads/leadsRoutes.ts:1348>); [server/src/modules/contacts/contactsCompaniesRoutes.ts:638](</home/mehedi/Desktop/ selsCRM/server/src/modules/contacts/contactsCompaniesRoutes.ts:638>); [server/src/modules/audit/auditTrashAutomationsRoutes.ts:171](</home/mehedi/Desktop/ selsCRM/server/src/modules/audit/auditTrashAutomationsRoutes.ts:171>); [server/src/modules/audit/auditTrashAutomationsRoutes.ts:279](</home/mehedi/Desktop/ selsCRM/server/src/modules/audit/auditTrashAutomationsRoutes.ts:279>)

### SD-26 | P2 | Replace the fixed November meeting week with a working calendar

**Evidence level:** Source confirmed.

WeeklyCalendarGrid exports a fixed 16-20 November 2026 week, permanently labels 18 November as Today, and uses fixed time slots. MeetingsPage starts with 19 November and preset times. Its source has no real previous/next-week date state.

**Why it matters:** The calendar becomes stale immediately and can hide current meetings even though My Day date helpers are more robust.

**Recommended change:** Generate the visible week from a selected Bangladesh calendar date, add previous/next/Today controls, agree the business week and support actual meeting durations. Offer a stage/date picker alternative to drag-only interactions.

**Acceptance check:** Navigate across month/year boundaries and verify Today on 25 November and later dates. Meetings must appear in the correct week and slot, including overlapping and off-slot meetings.

**Code references:** [src/features/meetings/components/WeeklyCalendarGrid.tsx:5](</home/mehedi/Desktop/ selsCRM/src/features/meetings/components/WeeklyCalendarGrid.tsx:5>); [src/features/meetings/pages/MeetingsPage.tsx:18](</home/mehedi/Desktop/ selsCRM/src/features/meetings/pages/MeetingsPage.tsx:18>)

### SD-27 | P2 | Standardize accessible dialogs, record links and keyboard workflows

**Evidence level:** Source confirmed.

The generic Modal is a clickable overlay without dialog semantics, focus trap, Escape handling or focus restoration. The lead-view overlay implements several of these features separately, demonstrating inconsistent primitives. Mobile record cards and several table rows use clickable divs rather than semantic links; HTML drag-and-drop is not a complete touch/keyboard Kanban interaction.

**Why it matters:** Keyboard and assistive-technology users can lose focus or be unable to use important workflows; mobile stage movement needs a reliable alternative.

**Recommended change:** Consolidate on one accessible overlay primitive; use labeled buttons/links, visible focus, error associations and suitable touch targets. Provide a keyboard/touch stage selector. Retain the stronger date picker and lead-overlay behaviors.

**Acceptance check:** Complete login, lead create/edit, filters, conversion, task scheduling and stage moves using only a keyboard. Verify focus return, Escape, screen-reader names and mobile interaction at the planned viewports.

**Code references:** [src/shared/ui/Modal.tsx:4](</home/mehedi/Desktop/ selsCRM/src/shared/ui/Modal.tsx:4>); [src/features/leads/components/LeadViewOverlay.tsx:24](</home/mehedi/Desktop/ selsCRM/src/features/leads/components/LeadViewOverlay.tsx:24>); [src/features/leads/components/LeadCards.tsx:8](</home/mehedi/Desktop/ selsCRM/src/features/leads/components/LeadCards.tsx:8>); [src/features/deals/components/DealKanbanBoard.tsx:21](</home/mehedi/Desktop/ selsCRM/src/features/deals/components/DealKanbanBoard.tsx:21>)

### SD-28 | P2 | Reduce bundle size and broad context rerenders after correctness is fixed

**Evidence level:** Build size measured; structural causes source confirmed.

All pages, including the 1,016-line landing page, are eagerly imported. The production JS bundle measured 634.67 kB, 160.44 kB gzip, with a Vite chunk-size warning. CRMProvider exposes one large object containing all entities/actions and updates its clock every 30 seconds. Demo localStorage serializes multiple whole collections when state changes.

**Why it matters:** Mobile startup and unrelated feature rerenders can become expensive. Loading every CRM entity into the browser conflicts with the 100,000-lead design.

**Recommended change:** Use route-level lazy loading, feature query caches and narrower contexts/selectors. Keep the clock local to deadline views. Keep large datasets server-paginated; reserve localStorage for small preferences/demo data.

**Acceptance check:** Measure initial JS and route loading before/after, profile common interactions with realistic page sizes, and verify changes preserve the approved layouts and no-data states.

**Code references:** [src/app/AppRouter.tsx:4](</home/mehedi/Desktop/ selsCRM/src/app/AppRouter.tsx:4>); [src/state/crm/CRMProvider.tsx:63](</home/mehedi/Desktop/ selsCRM/src/state/crm/CRMProvider.tsx:63>); [src/state/crm/persistence/crmStorage.ts:43](</home/mehedi/Desktop/ selsCRM/src/state/crm/persistence/crmStorage.ts:43>)

### SD-29 | P2 | Make the documentation describe the code that actually runs

**Evidence level:** Source confirmed.

The integration guide claims asynchronous live mutations, real attachments/imports and calculated reports, which the frontend does not implement. Documentation mentions BullMQ dispatch, but server source has no BullMQ/ioredis use: it polls MySQL. Prisma schema covers four models while the authoritative migration creates 33 application tables; Prisma is not the runtime data layer. OpenAPI is 3.0.3, not the README's 3.1 claim, and omits many implemented operation schemas/routes.

**Why it matters:** A new developer or AI agent can make incorrect assumptions and build on false completion claims.

**Recommended change:** Label implemented, demo-only, partially integrated and unverified behaviors. Generate/document DTOs, endpoints, migrations and permissions from maintained sources. Either complete/remove the Prisma artifact and unused queue dependencies, or clearly label their intended role.

**Acceptance check:** A fresh developer can follow README without private paths, use correct credentials/ports, start the stack, and reproduce each Verified requirement with a named test and actual result.

**Code references:** [server/docs/frontend-integration.md:17](</home/mehedi/Desktop/ selsCRM/server/docs/frontend-integration.md:17>); [server/docs/requirements-matrix.md:3](</home/mehedi/Desktop/ selsCRM/server/docs/requirements-matrix.md:3>); [server/prisma/schema.prisma:1](</home/mehedi/Desktop/ selsCRM/server/prisma/schema.prisma:1>); [server/docs/api.openapi.yaml:1](</home/mehedi/Desktop/ selsCRM/server/docs/api.openapi.yaml:1>); [LOCAL_DEV_DETAILS.md:19](</home/mehedi/Desktop/ selsCRM/LOCAL_DEV_DETAILS.md:19>)

### SD-30 | P2 | Add retention, recovery and backup verification for files and jobs

**Evidence level:** Source confirmed.

Exports have an expires_at check, but no cleanup job removes their bytes/rows. Imported source/error artifacts and preview jobs accumulate. Local storage is the only implemented adapter even though STORAGE_DRIVER accepts s3. The development service script stores MySQL data under /tmp and references a Redis binary inside another project. Operations documentation backs up MySQL but does not demonstrate synchronized file restore.

**Why it matters:** Storage can grow without bounds; a database-only restore can leave missing attachments; development data under a temporary directory is not durable operational storage.

**Recommended change:** Define retention per artifact, implement orphan/expired cleanup with metrics, back up database plus private files, and perform a restore drill. Use durable volumes for operational data and a portable service setup. Reject unsupported storage drivers or implement them.

**Acceptance check:** Restore database and files into a clean environment, open/download sampled attachments, and verify expired exports/import previews are removed without deleting active artifacts.

**Code references:** [server/src/integrations/storageAdapter.ts:166](</home/mehedi/Desktop/ selsCRM/server/src/integrations/storageAdapter.ts:166>); [server/src/modules/imports/importsExportsRoutes.ts:1116](</home/mehedi/Desktop/ selsCRM/server/src/modules/imports/importsExportsRoutes.ts:1116>); [server/scripts/local-services.sh:4](</home/mehedi/Desktop/ selsCRM/server/scripts/local-services.sh:4>); [server/docs/operations.md:83](</home/mehedi/Desktop/ selsCRM/server/docs/operations.md:83>)

### SD-31 | P2 | Limit optional automation to supported, testable rules

**Evidence level:** Source confirmed.

The rule builder accepts free-text When/If/Then descriptions, while the worker recognizes a few hardcoded text/type patterns. The stale-lead scan selects the first 100 candidates without excluding already executed candidates, so later stale leads can starve. Assignment/mention worker handlers do not fully revalidate live parent authorization despite comments implying they do.

**Why it matters:** An enabled rule can imply behavior the system does not execute, and stale jobs can send confidential context after permissions change. Optional automation should not delay required CRM reliability.

**Recommended change:** Offer only supported structured triggers/conditions/actions. Paginate or exclude processed stale candidates; make execution and side effects transactional. Revalidate parent access at dispatch and when returning notification content, with an agreed history policy.

**Acceptance check:** Create more than 100 stale leads, run repeated scans and confirm all are handled once. Disable rules and change ownership before dispatch; verify no stale confidential notification is delivered.

**Code references:** [server/src/modules/audit/auditTrashAutomationsRoutes.ts:390](</home/mehedi/Desktop/ selsCRM/server/src/modules/audit/auditTrashAutomationsRoutes.ts:390>); [server/src/jobs/outboxAndWorkerProcessor.ts:250](</home/mehedi/Desktop/ selsCRM/server/src/jobs/outboxAndWorkerProcessor.ts:250>); [server/src/jobs/outboxAndWorkerProcessor.ts:424](</home/mehedi/Desktop/ selsCRM/server/src/jobs/outboxAndWorkerProcessor.ts:424>)

### SD-32 | P2 | Reconcile demo exports, Git history and repository hygiene

**Evidence level:** Git and JSON inventory verified.

Only two commits are present; most modular frontend/backend/docs/tests/CI files are untracked or modified. The root JSON is valid, but its counts mention 10,000 synthetic leads while tables.leads contains only 18 sample leads. Database seeding rewrites some contact identities, while the JSON is built from frontend samples. The ignore file does not exclude .env, storage uploads or database export artifacts, and there is no Docker ignore file.

**Why it matters:** The working project cannot be reproduced from its committed history alone, and sample JSON is not a full database backup. Adding all untracked files indiscriminately could include local configuration/customer artifacts.

**Recommended change:** Preserve a reviewed snapshot, add appropriate ignore rules, keep sanitized example configuration, review untracked content, and commit coherent changes with checks. Label JSON as demonstration fixtures or build a real authorized data export. Define licensing/ownership for code and reference assets.

**Acceptance check:** A clean checkout contains all required source/config/tests, excludes runtime data and secrets, passes CI and starts from the documented setup. Sample export counts must match what the file actually contains.

**Code references:** [salesdesk_crm_db_seed.json:1](</home/mehedi/Desktop/ selsCRM/salesdesk_crm_db_seed.json:1>); [server/prisma/seed.ts:863](</home/mehedi/Desktop/ selsCRM/server/prisma/seed.ts:863>); [.gitignore:1](</home/mehedi/Desktop/ selsCRM/.gitignore:1>); [Dockerfile.web:5](</home/mehedi/Desktop/ selsCRM/Dockerfile.web:5>)

### SD-33 | P2 | Preserve the design while removing implementation-oriented product copy

**Evidence level:** Source confirmed with limited desktop/mobile visual review.

The UI exposes labels such as D26-D32, I15, DB Seed Active, JSONB schema descriptions and persona switching. Colors are duplicated between Tailwind tokens, CSS variables and numerous hardcoded values. The design reference uses a coherent navy/purple system; the reviewed rendering has strong purple emphasis and dense small text. Mobile dashboard/leads spot checks were usable without observed page-level horizontal overflow, but were not a full visual regression pass.

**Why it matters:** Salespeople see development concepts instead of clear workflow language, and broad color/theme changes are harder to maintain consistently.

**Recommended change:** Keep the approved layout and SVG designs. Use shared semantic tokens; move sample/database utilities to development-only screens; simplify labels; improve type scale, truncation, empty states and save/conflict feedback. Do not start with a wholesale redesign.

**Acceptance check:** Review the planned 1440x900, 1024x768, 390x844 and 360x800 profiles for priority workflows in light/dark modes, including loading, empty, error, conflict and long-content states.

**Code references:** [src/features/reports/pages/ReportsPage.tsx:91](</home/mehedi/Desktop/ selsCRM/src/features/reports/pages/ReportsPage.tsx:91>); [src/features/settings/pages/SettingsPage.tsx:34](</home/mehedi/Desktop/ selsCRM/src/features/settings/pages/SettingsPage.tsx:34>); [src/styles/index.css:5](</home/mehedi/Desktop/ selsCRM/src/styles/index.css:5>); [tailwind.config.js:9](</home/mehedi/Desktop/ selsCRM/tailwind.config.js:9>)

### SD-34 | P1 | Add end-to-end release checks that cover the actual user journey

**Evidence level:** Source confirmed.

The six frontend test files declare 38 tests for pure date/calendar/dashboard/lead/task/filter logic. Backend acceptance has 18 tests. There is no browser E2E suite, and CI does not build/start the backend image, run the worker as a separate process, exercise the real UI/API boundary, or run the performance suite. The EXPLAIN test asserts only that a plan row exists, not which index/scan behavior is used.

**Why it matters:** Passing checks currently miss broken login integration, fake saves, deployment startup and several demonstrated authorization/calculation bugs.

**Recommended change:** Keep existing tests and add a small high-value browser suite, contract tests, lifecycle permission regressions, isolated job-failure tests and a clean-container smoke test. Publish actual results instead of broad Verified labels. Use repeatable performance jobs with realistic roles/filters/concurrency.

**Acceptance check:** CI must prove login -> create/qualify/convert lead -> move deal -> task reminder -> import duplicates -> manager dashboard -> export -> delete/restore, with persisted read-back and negative authorization checks.

**Code references:** [tests/leadValidation.test.mjs:1](</home/mehedi/Desktop/ selsCRM/tests/leadValidation.test.mjs:1>); [server/tests/integration/acceptance.test.ts:1](</home/mehedi/Desktop/ selsCRM/server/tests/integration/acceptance.test.ts:1>); [server/tests/performance/leads100k.test.ts:39](</home/mehedi/Desktop/ selsCRM/server/tests/performance/leads100k.test.ts:39>); [.github/workflows/ci.yml:34](</home/mehedi/Desktop/ selsCRM/.github/workflows/ci.yml:34>)

### SD-35 | P1 | Update vulnerable frontend dependencies with an applicability review

**Evidence level:** npm vulnerability service result; exploitability not tested.

The approved npm audit returned four affected packages: vite (high), esbuild (moderate), react-router (moderate) and react-router-dom (moderate). Some results are transitive chains rather than independent vulnerabilities. The backend audit reported zero. Vite/esbuild findings largely concern development servers; several launch-editor advisories are Windows-specific. The current app uses declarative BrowserRouter, and the maintainer explicitly excludes declarative mode from the SSR-hydration advisory. See the [Vite advisory](https://github.com/vitejs/vite/security/advisories/GHSA-rq7h-c2jc-7f22), [esbuild advisory](https://github.com/evanw/esbuild/security/advisories/GHSA-67mh-4wv8-2f99), [Router redirect advisory](https://github.com/remix-run/react-router/security/advisories/GHSA-wrjc-x8rr-h8h6) and [Router SSR advisory](https://github.com/remix-run/react-router/security/advisories/GHSA-337j-9hxr-rhxg).

**Why it matters:** Known affected tooling should not remain the baseline, especially with Vite configured to bind to all interfaces. A package severity is not proof that this deployed CRM can be exploited through every listed advisory.

**Recommended change:** Review maintainer advisories and actual usage, upgrade to compatible supported patched releases, update lockfiles intentionally and test routing/build/dev behavior. Keep development servers private. npm suggests major-version upgrades; do not apply audit fix --force without compatibility review.

**Acceptance check:** Rerun full and production-only dependency audits, verify remaining findings are resolved or explicitly justified, and rerun the frontend suite, production build and browser route/session flows.

**Code references:** [package.json:11](</home/mehedi/Desktop/ selsCRM/package.json:11>); [package-lock.json:1](</home/mehedi/Desktop/ selsCRM/package-lock.json:1>); [vite.config.ts:15](</home/mehedi/Desktop/ selsCRM/vite.config.ts:15>)

## 8. Target architecture and implementation approach

### 8.1 Keep a modular monolith

The business has about 25 sales users and a single-company scope. The existing React/Express/MySQL architecture is adequate in shape. Microservices, multi-tenancy, a new frontend framework or a complete visual redesign would add work without fixing the demonstrated problems.

Keep domain modules, but separate route parsing, business transactions, authorization, queries and DTO formatting. The largest current route files range from roughly 900 to 1,400 lines and repeat rules across routes, imports, jobs and deactivation. Shared domain services should own the invariants that must hold in every path.

Suggested structure, introduced gradually while fixing a feature:

```text
src/
  auth/                       # resolved session state and protected routes
  services/api/               # typed HTTP client, contracts and errors
  features/leads/
    api/                      # list/detail/mutation requests and query keys
    model/                    # UI-specific pure helpers
    pages/ and components/    # preserve existing design
  demo/                       # clearly isolated fixtures/adapter

server/src/modules/leads/
  leadsRoutes.ts              # parse, authorize role, call service, serialize
  leadsService.ts             # transactions and business invariants
  leadsQueries.ts             # shared list/count/export predicates
  leadsSchemas.ts             # validated requests and response contracts

server/src/jobs/
  claim / execute / retry      # durable state transitions and observability
```

The folder names are proposals, not mandatory refactoring tasks. Avoid moving all files before correcting behavior. Use the current modules until a change makes a smaller extraction useful.

### 8.2 Establish one source of truth for live data

1. Resolve the session first and use the server's actual user/permissions.
2. Fetch list pages with server totals and stable query keys. Put filters/page/sort in the URL where return navigation must preserve them.
3. Fetch detail records by ID, independent of the current list page.
4. Send validated mutations with the expected version; use idempotency keys for retry-sensitive create/convert actions.
5. Await success, then update/refetch only the affected entities/aggregates. Keep inputs and display useful field errors on failure.
6. On logout/401/role change, cancel pending reads and clear the appropriate user cache.
7. Keep demo local state behind a distinct adapter so its convenience cannot be mistaken for persistence.

A query-cache library may help, but the important requirement is the data contract and lifecycle, not a particular dependency. React route code splitting can use the documented [lazy API](https://react.dev/reference/react/lazy); it should be added after functional integration, with appropriate loading/error boundaries.

### 8.3 Centralize policies and transactional invariants

Extend the existing scope policy rather than duplicating it. Parent-linked work, attachment access, report aggregation, exports and notifications need the same current authorization rules as record detail pages. This follows the primary [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) to enforce authorization consistently for every relevant access path.

Keep the identity registry, but document its invariants and enforce them through a service used by create/edit/convert/merge/trash/import. Keep DECIMAL and paisa arithmetic, and remove silent coercion between money strings and display numbers. Use shared field-diff auditing inside business transactions.

### 8.4 Choose one reliable background system

For this scale, a correctly implemented MySQL outbox worker can be sufficient. BullMQ is also an option if it is actually integrated and operated. Do not retain a documented Redis queue that the code never uses.

For a MySQL worker, claim a bounded batch under a transaction, persist its lease/owner, execute idempotent work and recover abandoned claims. MySQL documents `FOR UPDATE SKIP LOCKED` as suitable for avoiding contention on queue-like tables; it is a building block, not a complete delivery guarantee. See [MySQL locking reads](https://dev.mysql.com/doc/refman/8.0/en/innodb-locking-reads.html). Pair claim semantics with atomic side effects, retries, dead-letter review and metrics.

Imports should have independent concurrency and resource limits so they do not delay due reminders. Production email requires a real delivery adapter, failure states and staging proof.

### 8.5 Turn deployment into a tested artifact

- Build immutable web/API/worker images with matching output paths.
- Package migration and demo seed commands intentionally; migration runs once per deployment, demo seed only when explicitly selected.
- Use the same origin for UI and `/api`, with HTTPS and secure session cookies.
- Configure Nginx to serve the SPA entry point for application deep links while proxying API routes. The relevant routing primitive is documented in [Nginx try_files](https://nginx.org/en/docs/http/ngx_http_core_module.html#try_files).
- Keep MySQL/Redis internal in production, require secrets and store uploads in a durable private volume/object store.
- Validate production settings at startup and add health checks for schema readiness and worker freshness, not only SELECT 1.
- Run as a restricted application user and prove database/file backup restoration.

Use the [Express production security guide](https://expressjs.com/en/advanced/best-practice-security/) as a configuration reference, especially for transport/session protection and deployment hardening. These references support proposed fixes; the project-specific defects are established by local evidence above.

## 9. Ordered delivery roadmap

The original 12-working-day brief is an important business constraint, but the inspection cannot honestly promise that the remaining work fits within it. The ranges below are **rough planning estimates for one experienced full-stack engineer**, excluding waiting for business decisions, hosting access and major scope changes. Validate them after the first integrated workflow. They are not fixed-price or delivery commitments, and work may overlap where dependencies allow.

| Phase | Approximate effort | Work | Exit evidence |
|---|---|---|---|
| 0. Preserve and establish a safe baseline | 0.5-1 day | Review untracked files, exclude runtime data/secrets, preserve snapshot, isolate test DBs, record current results | Clean reproducible checkout; test commands refuse operational databases |
| 1. Make the stack runnable and secure the session boundary | 2-4 days | Fix production build/start/seed packaging, reverse proxy/SPA routing, session DTO/state, login/logout/CSRF, protected pages, remove live demo controls | Clean container boot and real login; invalid password/expired session tests; persisted write smoke test |
| 2. Close demonstrated access/control gaps | 2-4 days | Export reauthorization, task/meeting parent policy, mandatory versions, basic production config/secret validation | Negative permission matrix passes, including changes after job/export creation |
| 3. Complete one real sales journey | 3-5 days | Leads list/detail/create/edit, qualification, duplicate conflicts, conversion, contacts/company/deal relationship IDs, stage change/history | Browser journey persists after refresh and is visible correctly to manager/admin |
| 4. Complete operational features | 4-7 days | Remaining CRUD/admin, tasks/reminders/email, meetings/calendar, real files, custom fields, asynchronous imports, export filters | Worker restart tests; 10k-row import summary; real file round trip; custom-field type matrix |
| 5. Reconcile reporting and audit | 2-4 days | One reporting service, live reports/targets/CSV, complete audit diffs, history attribution | Fixture totals reconcile across dashboard/reports/CSV; field audit checks pass |
| 6. Release verification and handoff | 2-4 days | E2E/CI, realistic performance, mobile/accessibility pass, backup restore, deployment, docs/demo | All release gates below; live link with agreed demo accounts and main-flow demo |

The arithmetic sum is roughly **15.5-29 engineering days** before optional features; this is deliberately a range, not a confident schedule derived from screen count. With a hard 12-day remaining deadline, agree a smaller first release and obtain explicit business acceptance of any deferred requirement. Do not silently relabel required features as complete.

### First five concrete implementation tickets

1. **Safe reproducibility:** protect seed/test databases, correct ignore rules, preserve the working tree, and add a clean build/start smoke check.
2. **Live authentication:** session response contract, three-state loading, real login/logout/password behavior, CSRF setup, protected routes and cache clearing.
3. **Authorization regressions:** fix old-export leakage and task parent policy; add probes as permanent regression tests before refactoring those modules.
4. **Live leads:** server-driven pagination/search/filter/sort, detail-by-ID, asynchronous create/edit/delete/qualify/reassign with versions and read-back.
5. **Lead-to-deal acceptance journey:** real conversion, stable company/contact IDs, loss reason and closed-stage rules, persisted history, manager-scoped dashboard.

These tickets should end with small reviewable commits and demonstrated behavior. Do not bundle a full redesign, dependency overhaul or broad directory reshuffle into them.

## 10. Feature improvement specification

### Leads and customer records

- Make active/unconverted versus converted views explicit. The backend currently includes converted leads unless `includeConverted=false`, which differs from some documentation.
- Provide true list totals, clear active filters, retained navigation state and exact CSV matching.
- Resolve owner choices from permitted active assignees, not the complete demo user list.
- Show a helpful duplicate message with only the permitted owner/customer details and no link to a restricted record.
- Use consistent create/edit schemas. Distinguish missing, blank, zero and false.
- Conversion should show exactly what will be created or linked, validate target custom fields, and return the same result on an idempotent retry.
- Use real relationship IDs; renaming an account must not leave contradictory labels elsewhere.
- Merge should show surviving values and preserve all agreed histories, tasks, meetings, aliases and custom fields.

### Deals and pipeline

- Expose owner, stage, amount range and expected-close filters in the list.
- Keep Kanban appearance, but provide a keyboard/mobile move-stage action.
- Await stage saves; on failure restore the previous view and explain the reason.
- Apply the same closed-deal/loss rules to every mutation path, including pipeline migrations.
- Display actual closed date/value/owner separately from expected close and current ownership where relevant.
- Avoid quotation/PDF-generation work in the required first-release path; the original brief excludes it.

### Daily work

- Keep the existing Bangladesh date/deadline helpers and reusable date picker.
- Generate the meetings calendar from current/selected dates; confirm the company's working week.
- Keep today's scheduled work separate from all overdue work, and make completed items' display policy clear.
- Link tasks and meetings only to accessible parents, and maintain that rule after reassignment or team changes.
- Rebuild reminder delivery as a testable schedule lifecycle with observable pending/sent/failed status.
- Make mentions and assignments current-permission aware; define whether historical notifications retain customer text after access is lost.

### Admin and data tools

- Restrict live admin routes/navigation according to server-backed permissions. Client hiding is supplementary, never the authority.
- Use invitation/explicit password setup, safe deactivation preview and transactionally consistent work transfer.
- Give stage/custom-field edits a clear effect preview and migration policy for existing records.
- Turn import into upload -> mapping -> validation preview -> queued processing -> real progress/results -> failed-row download.
- State precisely what skip/update/create-anyway means under the identity uniqueness rule.
- Provide filtered exports from shared queries; separate data export from demonstration fixtures and backup.
- Use dynamic restore deadlines and show clear recovery/dependency conflicts.

### Dashboard and reports

- Supply charts with actual server aggregates while preserving the approved design.
- Put scope, date range, pipeline and metric definition near the controls without showing development IDs.
- Keep open pipeline/overdue work clearly labeled as current snapshots when historical periods are selected.
- Define source conversion as a meaningful cohort or period measure; a period's won deals divided by newly created leads in that period can be misleading if sales cycles span months.
- Preserve historical closing attribution and inactive salesperson history according to an agreed policy.
- Reconcile dashboard cards, funnel, report tables, drill-down IDs and exported totals with deterministic fixtures.

## 11. Testing and release gates

### Required automated checks

| Group | Minimum meaningful coverage |
|---|---|
| Session | Valid/invalid login, cookie refresh, CSRF, logout revocation, deactivation, wrong response shapes and expired sessions |
| Authorization | Three roles x own/team/other data across list/detail/search/nested relations/metrics/files/export/tasks/meetings/notifications; recheck after ownership/role/team changes |
| Identity | Concurrent duplicate attempts, phone/email ambiguity, optional identity clearing, conversion, merge, trash restore/purge and cross-scope redaction |
| Concurrency | Required versions, two-client competing reassignment, stale edits, idempotent retry with same and changed payload |
| Custom fields | Five types x four entities; zero/false/clear/required/invalid values; edit/import/filter/export consistency |
| Imports | 10k mixed rows, mapping, real external workbook fixtures, malformed/oversized inputs, all duplicate policies, mid-job restart and permissions changing during work |
| Jobs/email | Two workers, claim expiry, crash between marker/side effect, SMTP outage/retry, task reassignment/reopening/deactivation, delayed and obsolete reminders |
| Reporting | Independent expected totals, hidden-team fixtures, actual versus expected dates, inactive/historical ownership and matching CSV exports |
| Deployment | Build image, empty database boot, migration failure, restart without reseed, deep-link refresh, remote-browser API path, worker liveness |
| Browser | Real persisted lead-to-won journey, errors/conflicts without fake success, direct record URLs, real file upload/download and mobile workflow |

Existing tests should be retained. These additions are targeted at uncovered behavior, not tests that merely repeat implementation details.

### Performance plan

Keep the existing 100k test, but capture exact versions, hardware, memory, dataset and query plans. Use separate test databases and record warm/cold behavior. Measure role-scoped lists, the actual search/filter predicates, custom-field filters, count queries, deeper pagination, dashboard/reports, exports and 10k imports. Add realistic concurrent users and imports/reminders together. Assert useful index/rows-examined expectations rather than only the existence of an EXPLAIN response. The frontend must request pages rather than ingest the whole dataset.

The current test's two-second threshold is a project benchmark, not a universal usability target. Agree actual response targets and acceptable reminder delay with the business after measuring representative infrastructure.

### Release gate

Do not mark the project ready solely because the test/build commands pass. Release evidence should include:

- Real role-specific login and persistent UI mutations, with no demo controls/sample success in API mode.
- Closed P0 issues and required P1 behavior accepted or explicitly deferred by the business.
- No inaccessible customer data through old exports, secondary records, aggregates, notifications or files.
- A main-flow browser run and a negative permissions run against the same build intended for deployment.
- Correct reporting totals and export reconciliation from a known dataset.
- Successful worker failure/recovery and actual staging email delivery.
- Clean one-command startup, deep-link refresh and safe restart on empty and populated volumes.
- A database-plus-files restore drill and defined operational owners/retention.
- Reviewed production configuration, dependency checks, clean CI and a recorded release commit.
- A live link, agreed demonstration logins, accurate README and short demo of lead-to-won, duplicate import and manager reporting.

## 12. How to continue safely with AI assistance

The issue is verification discipline, not whether Gemini or ChatGPT wrote a particular component. Use an AI assistant for bounded tasks with observable completion criteria. Avoid a broad instruction to "finish the entire CRM" followed only by a generated summary.

For each task, provide the relevant finding ID, business rule, current code locations and acceptance check. Ask the assistant to inspect first, preserve the approved design, implement one behavior, run meaningful checks and show the persisted result. Keep changes small enough to review. Do not allow an assistant to mark a requirement Verified solely because it created a file or because TypeScript compiled.

### Reusable first implementation brief

> Work on the current SalesDesk CRM snapshot. Preserve the approved layout, colors, SVG charts, date picker and responsive shell. Start with SD-05 and SD-04: protect existing databases from test/seed resets and make the production build/start path consistent. Use an isolated test database and never reseed operational data. Package migrations and optional demo seeding intentionally. Verify a clean backend production start and a fresh Docker Compose boot, then a restart retaining data. Report exact tests run, results, remaining limitations and changed files. Do not mark unrelated integration features complete.

### Reusable live-integration brief

> Implement SD-01, SD-06 and the lead portion of SD-07 only. Resolve `/auth/me` as `{user, csrfToken, ...}`, add real API login/logout, protected loading/auth states and token/cache handling. Make lead list/detail/create/edit/qualify/reassign asynchronous and server-paginated, with required versions and structured errors. Keep forms open on failure and await server success before showing success or closing. Disable demo persona/reset actions in API mode. Verify login -> create lead -> reload -> read from another session, direct record URL beyond the first 100 records, 401 expiry, duplicate conflict and stale-version conflict. Preserve the existing appearance.

### Reusable correctness-review brief

> Review the current diff against the selected SalesDesk inspection finding IDs. Trace every accepted request field to persisted data, and every returned customer field to an authorization decision. Check imports, workers, exports and admin migration paths in addition to ordinary UI routes. Distinguish source-confirmed risks from reproduced failures. Add regression cases for demonstrated bugs, run the appropriate checks, and update documentation to match actual verified behavior. Do not rewrite unrelated modules or generate completion claims without evidence.

These briefs are starting artifacts. Before execution, re-read the current source because it may change after this inspection. Preserve and review the user's uncommitted work rather than resetting it.

## 13. Decisions that need business input

These decisions can be documented while technical repairs proceed. They are not a reason to stop all work.

| Decision | Recommended starting position | Why it matters |
|---|---|---|
| Duplicate `create_anyway` versus global identity uniqueness | Preserve strict uniqueness; replace the option with an explicit review/quarantine workflow unless the business approves a different model | The original requirements conflict; silently creating active duplicates violates a core goal |
| Contact identity requirements | Allow one valid phone or email, with forms matching backend rules | Current UI requires both while backend allows either |
| Converted lead identity edits | Make historical identity read-only or update the canonical contact transactionally | Prevents registry/display divergence |
| Reassignment and linked work | Define transfer/detach/access policy for tasks, meetings, files and historical notifications | Parent access can change while secondary ownership remains |
| Historical revenue attribution | Use actual closing owner/team/value and retain inactive users in historical reports | Current staff moves should not rewrite history unintentionally |
| Currency input precision | Accept exactly two decimals or use explicitly agreed rounding; show paisa where money is edited/reconciled | Current truncation/whole-taka display is implicit |
| Week and meeting availability | Confirm actual company business week and working hours | Fixed Mon-Fri demo calendar conflicts with other Sunday-based week helpers |
| Website capture security | Prefer server-to-server secret verification when an owned website backend is available; otherwise document the intended public-form abuse controls | Current secret is optional and public submissions are accepted by design |
| Retention and purge | Agree database/file retention, restore dependencies and who can purge early | A 30-day restore promise needs consistent lifecycle behavior |
| Release scope | Complete required CRM flows first; defer quotation builder/marketing expansion/generic automation | Original brief explicitly deprioritizes or excludes these extras |

## 14. Repository and documentation handoff

### Documentation to update after implementation

| Document | Required correction |
|---|---|
| README | Accurate quick start, safe tests, current ports/credentials, real mode behavior and production release steps |
| Frontend integration guide | Replace claims of complete mutations/files/imports/reports with actual verified status and contracts |
| Requirements matrix | Link each requirement to an actual assertion or browser acceptance result; separate partial/demo/unverified |
| Schema/permissions docs | Use SQL as authority; document invariants, parent scopes, all 33 tables and historical attribution |
| OpenAPI | Complete request/response schemas, all relevant routes/methods, errors, pagination, versions and file endpoints |
| Operations | Migration/seed separation, worker strategy, production email, reverse proxy, secrets, backup+files restore and retention |
| Local development details | Remove dependence on private machine paths/another project's Redis binary; keep credentials explicitly development-only |
| Design decisions | Retain important visual constraints and record new business-rule decisions with dates and validation |

CI should install from lockfiles with `npm ci` once manifest/lock consistency is established; npm documents its clean/frozen installation behavior in the official [npm ci guide](https://docs.npmjs.com/cli/v11/commands/npm-ci/). Do not run an automatic force-upgrade as part of unrelated feature work. Review vulnerability advisories, update deliberately and rerun the relevant checks.

### Supporting deliverables

- [Prioritized backlog](</home/mehedi/Documents/Codex/2026-11-25/home-mehedi-desktop-selscrm/outputs/SalesDesk_CRM_Prioritized_Backlog.csv>): the same 35 findings, with priority, evidence, impact, change and acceptance criteria, suitable for importing into a tracker.
- [Evidence and file inventory](</home/mehedi/Documents/Codex/2026-11-25/home-mehedi-desktop-selscrm/outputs/SalesDesk_CRM_Inspection_Evidence_and_Inventory.md>): concise verification record, dependency findings, scope exclusions and the project file inventory.

The report is the planning baseline. The next useful outcome is a verified live sales journey on a clean runnable stack, followed by the remaining required features and release evidence.
