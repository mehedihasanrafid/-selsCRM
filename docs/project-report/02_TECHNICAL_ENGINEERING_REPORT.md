# SalesDesk CRM V2 Technical Engineering Report

**Architecture, verification and engineering handover**

**Table 1. Document control**

| Document control | Value |
|---|---|
| Organization | [Organization name] |
| Prepared by | [Prepared by] |
| Designation | [Designation] |
| Supervisor | [Supervisor name] |
| Version and date | 1.0 · 1 December 2026 |
| Branch | feature/salesdesk-crm-v2 |
| Base | d4fbe30485bfe4751a083651f6505654539eaffb |
| Inspected head | d6c714aaefa7158b2b3aa17d74d62aed4df82465 |
| Intended review | Engineering acceptance and maintenance |
| Approval date and signature | [Approval date] · [Signature] |

The implementation supports a persistent sales workflow with a React application, an Express API, a MySQL schema and a separate outbox worker. The engineering milestone has evidence for owner review. Staging and production approval depend on the controls and tests recorded in sections 13–16.

<!-- page -->

## Contents

**Table 2. Contents**

| Section | Topic | Page |
|---|---|---:|
| 1 | Scope, requirements and traceability | 3 |
| 2 | CRM semantics and operating model | 4 |
| 3 | Lead qualification and conversion | 5 |
| 4 | Opportunity lifecycle and reporting | 6 |
| 5 | System and deployment boundaries | 7 |
| 6 | Request, persistence and worker architecture | 8 |
| 7 | Stack and dependency decisions | 9 |
| 8 | SQL schema and integrity | 10 |
| 9 | API and integration behavior | 11 |
| 10 | Frontend, usability and accessibility | 12 |
| 11 | Engineering quality | 13 |
| 12 | Security and authorization | 14 |
| 13 | Verification and performance | 15–16 |
| 14 | Operations, recovery and rollback | 17 |
| 15 | Change history and residual risks | 18 |
| 16 | Maintenance and release decisions | 19 |
| Appendix A | Source and evidence references | 20 |

**Evidence conventions.** Code and declarative configuration were inspected at the stated SHA. Preserved logs and screenshot files were independently read and reconciled. Execution was not repeated for this documentation task. PASS applies to the tested condition. PARTIAL marks a capability with incomplete evidence or coverage. FAIL means evidence missed an explicit criterion. NOT TESTED identifies an unexercised check. BLOCKED indicates an external prerequisite. NOT APPLICABLE identifies a capability outside the inspected scope.

In this package E01–E15 refer to the evidence index. Source identifiers remain repository-relative. The Markdown appendix includes full schema and route inventories. The reports keep enough context to be read on their own.

<!-- page -->

## 1 Scope requirements and traceability

SalesDesk targets one organization and multiple sales teams. The principal documented requirements come from backend/docs/requirements-matrix.md and backend/docs/permissions.md. The V2 tracker adds live UI acceptance and release gates. The actors below follow the permissions implemented in code. They do not imply additional job titles or stakeholder interviews.

**Table 3. Requirements and acceptance**

| Requirement | Origin | Observable acceptance | Status |
|---|---|---|---|
| R1 Secure session | Documented | Expiry, revocation and cookie CSRF reject invalid requests | PASS |
| R2 Owner scope | Documented | Former owner loses direct and indirect access after transfer | PARTIAL |
| R3 Sales conversion | Documented | Qualified lead converts once under retry and persists links | PASS |
| R4 Versioned close and reopen | V2 | Close is timestamped. Privileged reopen retains reason and old close. | PASS |
| R5 Import validation | Documented | Preserve blank column placement and report successes and errors separately | PASS |
| R6 Responsive workflows | V2 | Navigate the selected routes at four widths and two themes | PARTIAL |
| R7 List and search response | V2 | Sequential fixture p95 ≤300 ms list and ≤500 ms search | PARTIAL |
| R8 Recovery | V2 | Restore synthetic DB and storage, verify integrity and document limits | PARTIAL |

Executives manage their own records. Managers administer scoped sales and targets across relevant teams. Administrators manage organization-wide ownership plus restricted configuration and lifecycle operations. Supervisors approve project and deployment decisions outside the application.

Inferred operational requirements include a staging restore rehearsal, credential rotation evidence and alerting for worker failures. These are proposed acceptance gates. The code exposes neither a separate supervisor role nor tenant isolation.

Sources E01, E03, E04, E07, E11–E15.

<!-- page -->

## 2 CRM semantics and operating model

**Table 4. CRM entities**

| Entity | Operational meaning | Integrity or scope |
|---|---|---|
| User and team | Account, assignment and reporting group | Active status, role, membership and optional managed teams drive scope |
| Lead | Unconverted sales signal with person and company context | Owner, status, score, source and canonical identity |
| Canonical person and identity | Link normalized phone/email to a lasting person | Registry uniqueness across lead/contact workflows |
| Contact | Identified relationship or stakeholder | May reference a company and canonical person |
| Company | Customer or prospect organization | Segmentation and related contacts/deals. A company alone does not imply a sale. |
| Deal | Opportunity with commercial value and expected date when known | Pipeline, stage flags, owner, close facts and history |
| Task and meeting | Follow-up obligation and scheduled interaction | Assignee/owner plus linked parent scope |
| Activity and audit | Sales interactions and record of attributable changes | Separate query surfaces for operational history and governance |
| Job and notification | Deferred work item and user-facing delivery | Initiator or recipient scope plus domain checks |

Lead qualification and opportunity stages answer different questions. Qualification assesses whether to pursue a lead. Pipeline stages describe where an opportunity stands. Stage counts are a snapshot, and lead conversion requires a consistently bounded cohort before it can represent funnel efficiency.

Contacts and companies can exist before a win. The system has no separate customer master or documented first-purchase event to support a lead-to-customer conversion rate. Opportunity conversion is an implemented transaction. Bookings arise from won deals. Forecasting beyond the current weighted projection requires dated snapshots, acceptance criteria and validated stage probabilities.

Sources E11–E13.

<!-- page -->

## 3 Lead qualification and conversion

A rep captures name, company context and eligible identity details. Phone and email normalization and registry checks reduce duplicates. Status and score can change as evidence is collected. Qualification clears a disqualification reason. Unqualification records a supported reason. The UI provides list, detail and create/edit paths. Backend aliases and operation-specific versions require API-level contract checks when new clients are added.

![Figure 1. BPMN-style sequence of the implemented qualification and conversion path. Diamonds represent business decisions.](diagrams/06-lead-business.svg)

Conversion locks the lead and checks the authenticated caller's current owner scope before returning an existing conversion. A new conversion validates qualification and related records, links or creates a contact and company, optionally creates a deal and writes conversion and audit facts in a transaction. A retry returns the existing conversion links instead of creating duplicate records. The live UI can select the optional opportunity and send amount and expected close when known.

Invalid identity, unavailable relationships, ineligible status and version conflicts are important failure outcomes. The identity registry also protects competing writes. Targeted failure tests include concurrent identity duplication. Conversion alone does not mark a deal won or create an invoice.

Sources E03, E04 and E12.

<!-- page -->

## 4 Opportunity lifecycle and reporting

Pipeline stage flags identify a won or lost terminal state. A stage change must remain in the deal's pipeline. Closing won requires an exact nonnegative amount, with zero treated as known. Lost requires an allowed reason. The write records an actual close instant and attribution. An administrator reopening into an open stage must explain why. Closing facts clear from the current deal state, and historical stage and audit entries preserve the prior decision.

![Figure 2. Configured opportunity lifecycle. Internal moves depend on existing pipeline stages.](diagrams/07-deal-state.svg)

**Table 5. Metric definitions**

| Metric | Basis and caveat |
|---|---|
| Leads created | Current scoped active lead records created in the Dhaka reporting period |
| Booked value | Currently won records in an actual-close window, with saved close value preferred |
| Open pipeline | Current nonterminal deals, known values plus count with unknown amounts |
| Win rate | Won ÷ closed within the selected report context, with null at zero denominator |
| Target attainment | Booked value against applicable monthly user targets. Unavailable periods stay unknown. |
| Weighted forecast | Forward estimate from expected dates and probabilities. No frozen forecast accuracy series. |

Current visibility and terminal state affect historical views. Report-level attribution and denominator differences require reconciliation before external management reporting. A snapshot stage ratio in the report API does not measure stage-to-stage transitions.

Sources E03, E11 and E12.

<!-- page -->

## 5 System and deployment boundaries

The product uses a feature-oriented SPA and modular monolithic API. The API and worker are separate runtime processes over shared SQL state. Route modules own domain handlers and may contain validation, query and transaction logic together. The core supplies database, audit, error and migration helpers.

![Figure 3. C4-style container view. Solid arrows show application data flow.](diagrams/02-container.svg)

The web build selects its workspace from VITE_CRM_DATA_MODE. API is the default and calls the configured API prefix with credentials. Demo loads separate seeded browser-local state and exposes a richer prototype surface. Live reads wait for session bootstrap. The browser client keeps CSRF in memory. An authenticated JSON response passes through the common envelope and resource hook.

Nginx serves static assets and SPA fallback. Compose builds the UI with a browser URL for the host API port. A same-origin production proxy, TLS and trusted proxy handling need environment configuration and verification. Redis and Mailpit are supplied in Compose. The inspected outbox processor uses MySQL and does not obtain work from Redis. SMTP is optional according to runtime mode and capture settings. File bytes live behind a storage adapter, with metadata and ownership in SQL.

Sources E09, E11, E13 and E15.

<!-- page -->

## 6 Request persistence and worker architecture

**Table 6. Request and persistence stages**

| Step | Implementation and transaction boundary |
|---|---|
| 1 Receive | Request ID, security headers, configured CORS, cookie and body parsing |
| 2 Authenticate | Hash opaque token, load current session and user, apply cookie CSRF to mutations |
| 3 Authorize | Resolve role, owner set and active assignment targets. Recheck parent scope where relevant. |
| 4 Execute | Validate fields and expected version. Use parameterized SQL and row locks in workflows such as lead conversion and stage transition. |
| 5 Publish | Domain changes, history and outbox inserts share transactions on the critical paths. |
| 6 Respond | Return structured data, pagination, domain errors or an authorized CSV/file body. |
| 7 Process | Worker leases one MySQL connection and advisory lock. Eligible events process in bounded batches. |

Transient MySQL deadlocks can be retried by the transaction helper. Version conflicts are surfaced for refresh and reapply. The worker updates attempt counters, reschedules failed attempts with delay, and eventually marks events failed. Per-row import persistence and reminder schedule versions improve replay safety.

External email delivery and its durable confirmation are separate operations. A crash between them remains a window requiring testing and reconciliation. Application readiness checks MySQL. It does not prove worker progress or storage and SMTP readiness.

![Figure 4. Import initiation, worker lease and durable results.](diagrams/12-import-worker.svg)

Sources E03, E06, E12 and E13.

<!-- page -->

## 7 Stack and dependency decisions

**Table 7. Core stack**

| Technology and locked version | Layer and purpose | Rationale and limitation |
|---|---|---|
| React 18.3.1 | Browser UI | Existing components and established local state patterns. Demo context remains broad. |
| React Router DOM 6.30.6 | SPA routes | Existing client routing and lazy boundaries. Dated advisories require review and an upgrade plan. |
| Vite 6.4.6 | Build | Separate API and demo asset graphs. Build settings determine the runtime entry. |
| TypeScript 5.9.3 | Web and server | Type checking around DTOs and JSX. Several DB and HTTP boundaries still use any. |
| Tailwind CSS 3.4.19 | Visual system | Preserves existing utility styles. Demo/live styling behavior differs. |
| Express 5.3.0 and mysql2 3.24.6 | HTTP and SQL | Existing routing and explicit transaction control. Handlers still have large responsibilities. |
| MySQL 8.0.46 | Review database | InnoDB constraints, DECIMAL and row locking. Must measure real query plans and production load. |
| Node 24.17.0 review, Node 22 CI config | Runtime | Verified local execution. Hosted runtime and image behavior remain untested. |
| Vitest 4.1.12 and Supertest 7.3.1 | API testing | Direct HTTP assertions against a disposable database. A single integration file couples many cases. |

Versions with exact lock data and runtime identity appear in the [technology appendix](evidence/technology-versions.md). The code continues with the existing architecture because transactional scope and a unified release were more valuable than a separate service per domain. Feature-local reads avoid adding a query cache. SQL remains visible to maintainers at the cost of manual DTO/contract synchronization.

Sources E01, E10, E11 and E13.

<!-- page -->

## 8 SQL schema and integrity

The numbered SQL migrations are authoritative for runtime structure. The Prisma model is a reference. The mysql2 migrator applies ordered directories and records each applied identifier. DDL auto-commit and schema privileges need a recovery plan for incomplete migrations. Migration 0002 makes unknown lead budget and deal value or expected close nullable, preserving existing known zeros.

![Figure 5. Core SQL relationships. Optional links and ownership are shown explicitly. The data dictionary lists support tables and constraints.](diagrams/04-erd.svg)

InnoDB foreign keys enforce many owner and domain relationships. Polymorphic type/id fields require handler-level validation even where typed foreign keys coexist. Stage and pipeline references are checked together during application writes. Stable decimal strings preserve 2-digit BDT amounts, and presentation numbers must not become the accounting source. Denormalized titles and owner names preserve context but can diverge from current entity names.

The schema uses a registry unique key for normalized identity, session token uniqueness, scoped listing indexes, reminder delivery uniqueness and import row uniqueness. Lead paging moved to IDs before hydration. Large offsets, wide search predicates and independent count and page reads remain scaling and consistency considerations.

Sources E07, E11 and E12. The full [field and constraint inventory](evidence/schema-inventory.md) provides exact types, keys and indexes.

<!-- page -->

## 9 API and integration behavior

Routes mount below /api/v1. JSON success returns data and meta. The common error handler returns a code, message, field errors, details and request ID. Lists include paging metadata. CSV and attachment downloads are exceptions and follow content types and current authorization. Browser API paths stay below the configured prefix and do not follow redirects.

**Table 8. API operation groups**

| Area | API behaviors |
|---|---|
| Auth and account | Login, current session, logout, password change and profile |
| CRM | Owners, scoped lead/contact/company/deal lists and details, qualification, conversion and stage changes |
| Daily operations | Work lists, activity timeline, linked or personal tasks, meeting and outcome, notifications |
| Insights | Dashboard, report types and scoped search |
| Governance | Pipeline and user operations, audit, trash, custom fields and automation |
| Exchange | Authenticated import and exports, private attachments and signed external lead intake |

A representative read is `GET /api/v1/leads?page=1&pageSize=25&status=New`. A scoped stage mutation sends version and stageId. Moving to a lost stage requires lossReason. An authorized reopening requires reopenReason. Example values and payload caveats are in the API reference.

The static inventory found 97 runtime operations including aliases and 58 in OpenAPI. All specification paths were found in source. The 39 source-only operations include reports, file/export paths and core record mutations. Compare runtime declarations and emitted JSON before generating a client. Browser login omits the bearer token in Origin-bearing responses. The spec must describe it as conditional. Direct and linked role behavior is determined by the running code.

Sources E11–E13 and [route comparison](evidence/api-route-inventory.md).

<!-- page -->

## 10 Frontend usability and accessibility

The router holds session state in the API workspace and delays protected screens until bootstrap resolves. Read hooks key on URL and a revision counter and abort obsolete reads. Mutations show pending status and reload relevant records. Filter/page state is in URLs. Local storage holds theme and layout, and the lead workspace keeps a per-session/user view. The fictional demo uses its own fixtures and local state.

![Figure 6. Live leads workspace. Search, filter, selection and pagination offer visible next actions.](screenshots/04-v2-leads.png)

**Table 9. Usability review**

| Usability criterion | Evidence | Gap |
|---|---|---|
| Status and recovery | Pending, error and empty messages. Reload guidance for stale edits. | Wider offline, slow and interrupted flows |
| Recognition and consistency | Domain labels, stable navigation and filtering, accessible stage select | Remaining differences between demo and live screens |
| User control | Native dialogs, Escape, command search and mobile More | Full keyboard return-focus and zoom coverage |
| Error prevention | Required fields, server validation and explicit selections | Cross-field and related-record errors need more assistive testing |

Automated axe scans found zero findings in 14 route/theme combinations at desktop width. Screen reader navigation, zoom, keyboard-only completion and broader interactive-state contrast remain untested. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [Nielsen Norman Group heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/)

Sources E04, E05 and E11.

<!-- page -->

## 11 Engineering quality

**Table 10. Engineering quality**

| Principle | Implementation evidence | Remaining weakness |
|---|---|---|
| Separation of concerns | App composition, auth middleware, policy helpers, domain routes and worker process | Route files still mix DTOs, SQL, access checks and state transitions |
| Single responsibility | Money/date helpers, identity utilities, lead list query and private storage adapter | Some handlers change domain state and assemble presentation data |
| DRY | Shared lead list/export query, work scope and outbox helper | Explicit duplicated relationship checks require review as endpoints evolve |
| KISS and YAGNI | One SQL authority, explicit mode switch, bounded feature-local reads | Separate demo/live UI paths increase maintenance when features diverge |
| Type safety and encapsulation | TypeScript build, versioned API mutations, normalized decimal helpers, structured errors | Generic request bodies and query rows can drift from OpenAPI |
| Cohesion and coupling | Business modules share a common actor contract and database helpers | Reports join domain tables directly and risk semantics drift |
| Testability | Private fixture, mail capture, substantive HTTP and browser regression cases | Shared integration state, limited crash and staging coverage |
| Scalability | Lazy assets, server pagination, indexed listing and advisory worker lease | Search scans, process-local rate limiting, single drain loop and no production load evidence |

A component diagram and module map accompany the package. No enterprise pattern is inferred from module naming. Proposed improvements focus on extracting tested seams, DTO contract checks and query profiling. Large refactors should preserve transaction semantics and the existing observed acceptance flows.

Sources E01, E03, E04, E07 and E11–E13.

<!-- page -->

## 12 Security and authorization

Credentialed browser requests use HttpOnly SameSite=Lax cookies with Secure in production. Sessions store token hashes, expiry and revocation. Password changes replace the active session and revoke other sessions in a transaction. Bearer authentication is available for non-browser clients. Proxy hop assumptions, token handling and distributed rate limits need staging review.

**Table 11. Permission overview**

| Capability | Executive | Manager | Admin |
|---|---|---|---|
| CRM owner scope | Own | Assigned and managed teams | Organization |
| Reassign lead or deal | Restricted | Active scoped target | Active organization target |
| Reopen closed deal | Denied | Denied | Required reason and version |
| Target change | Denied | Scoped users | Organization |
| Audit, purge and pipeline configuration | Restricted | Restricted | Role-gated |
| Import/export and files | Own job or record scope per endpoint | Role/owner scope per endpoint | Role/owner scope per endpoint |

Parameterized queries and fixed identifier maps reduce injection risk. React text rendering, protected file responses, validated upload types and CSV field escaping help at the presentation boundaries. These are source and test observations. Broader review needs a dependency update, end-to-end scope tests, restore concurrency checks, secret and artifact handling, and a deployment-specific TLS/proxy review.

The historical secret exposure decision belongs to the owner. Current-tree untracking does not determine whether any historical credential remains issued. OWASP ASVS 5.0.0 informed the review categories. No ASVS level is asserted. [OWASP ASVS](https://asvs.owasp.org/)

Sources E01, E03, E10 and E13.

<!-- page -->

## 13 Verification summary

**Table 12. Verification evidence**

| Category | Method and evidence | Result and limitation |
|---|---|---|
| Frontend | Node test runner on six files with individual results | PASS · 38 assertions. No coverage ratio. |
| API & DB | Supertest/Vitest, private MySQL 8 fixture | PASS · 23 tests with role, identity, import/export, work, close/reopen and admin cases |
| Browser | Chrome and Playwright against built UI and private API | PASS · Protected routes, persistence, customer, work and import walkthroughs |
| Responsive and axe | Four viewport sizes, two themes, 14 desktop axe scans | PARTIAL · Zero findings in selected scans. Manual full coverage pending. |
| Build modes | Locked Vite and backend TypeScript output | PASS · API, demo and backend artifacts |
| Startup | Built production-mode API and worker, disposable MySQL | PASS for fixture · No Docker or hosted deployment run |
| Recovery | Fixture dump and restore, five table checksums and recursive storage comparison | PASS for fixture · No production recovery timing |
| Dependency audit | Dated npm audit artifacts | FAIL for clean gate · Two moderate frontend results |
| Provider crash and rollout | No corresponding run | NOT TESTED |

The V2 review used Node 24.17.0 and npm 11.13.0 on Linux. The browser logs, builds, axe records, benchmark arrays and restore markers are preserved. This report extracted counters and reviewed the tests that produced them. A passing assertion identifies exercised scenarios rather than aggregate code coverage. A route accessibility result identifies scanned DOM states only.

Sources E02–E10.

<!-- page -->

## 13.1 Performance and benchmark interpretation

The benchmark used 100,018 active synthetic leads and one concurrent request. Twenty administrator list requests used New status, page size 25 and pages 1–10 repeated. Twenty global searches used Software. Ten dashboard reads ran in the same harness. No explicit warmups or cache resets were recorded. Percentiles below are recalculated from the stored arrays.

**Table 13. Lab latency**

| Endpoint | Before p50 / p95 ms | After p50 / p95 ms | Review target |
|---|---:|---:|---|
| Lead list | 948.2 / 1,017.0 | 23.2 / 48.0 | PASS ≤300 p95 |
| Global search | 903.6 / 931.7 | 898.0 / 955.4 | FAIL ≤500 p95 |
| Dashboard | 306.1 / 392.2 | 179.9 / 214.5 | Observation only |

p50 here uses the upper middle sorted sample. p95 uses nearest rank. The SQL optimization pages lead IDs before hydration and orders with a deterministic tie-break. The scoped EXPLAIN used idx_leads_owner_del_created. Current global search still spans multiple tables and substring predicates. Measure each branch with its owner and text match before changing search semantics or indexes.

An authenticated dashboard reload recorded 70,727 gzip bytes of route JavaScript and calls to auth/me and dashboard. An earlier eager baseline observed 167.37 kB gzip under a different installed dependency tree. The final API build log records chunk sizes and build duration, which depend on toolchain and host load.

Results are lab observations. Cache, data distribution, concurrency, production latency and real user experience remain unmeasured.

Sources E07–E09. [Performance annex](11_PERFORMANCE_BENCHMARKS.md)

<!-- page -->

## 14 Operations recovery and rollback

**Table 14. Operations**

| Area | Verified path or required operation |
|---|---|
| Local API | Install from lockfiles, build server and run the disposable preview. Connect Vite on loopback with an explicit API URL. |
| Local demo | Build with VITE_CRM_DATA_MODE=demo and serve the resulting static application. |
| Runtime | Build emits dist/server.js and dist/worker.js. Start both with validated environment and runtime assets. |
| Migration | Run ordered SQL as an authorized migrator before admitting traffic. Review schema changes and backup first. |
| Health | API liveness and SQL readiness. Add target-specific worker, queue age and storage monitoring. |
| CI | Workflow config checks master and V2 changes with MySQL service. Hosted execution was not observed. |
| Backup | Copy MySQL state and matching attachment storage and validate checksums plus file access. |
| Rollback | Proposed staging drill. Restore matched artifacts after an incompatible migration, or roll back app binaries only after schema compatibility is confirmed. |

The fixture helper initializes socket-only MySQL, a private temporary database and storage, test-only mail capture and the application account. Tests and seeds assert that the environment is disposable. Staging and production need least privilege, actual proxy/TLS validation, secured retention and an approved deployment and restore plan.

![Figure 7. Fixture verification and proposed staging recovery boundary.](diagrams/14-recovery.svg)

Sources E06, E13 and E15.

<!-- page -->

## 15 Change history and residual risks

**Table 15. Commit milestones**

| Revision | Engineering milestone |
|---|---|
| bcec15a | Private fixture and build/runtime repairs and active-tree artifact hygiene |
| 2015487 | Session, record scope, transactional sales and worker behavior |
| 6b73afa | Separate live/demo workspaces and scoped API/browser functionality |
| e219a6f | Live company and contact edits and linked navigation |
| 0b49cb5 | Reasoned reopen and preservation of prior close details |
| d6c714a | V2 evidence, release notes and continuation documentation |

The expected review SHA matches the inspected branch. Its base remains at the inspected master SHA. No later source commits were present at discovery. The package is a documentation-only addition. This history describes changes and their review evidence. Commit and file counts are not quality scores.

**Table 16. Residual risk**

| Risk | Priority | Required acceptance |
|---|---|---|
| Historical credentials and artifacts | P0 | Owner records remediation or justified non-applicability |
| Stale linked access and restore scope | P0 | Regression matrix across roles and transitions passes |
| Worker crash gap and staging controls | P0 | Restart, replay, recovery and TLS deployment rehearsals pass |
| Search latency and Router advisories | P1 | Repeat comparable lab and resolve documented alerts |
| Business and UX coverage | P1 | Live administration, handoff, defined KPI semantics and manual accessibility |
| Commercial extensions | P2 | Owner approves scope and evidence for configurable behavior |

Sources E01, E07, E10 and E14.

<!-- page -->

## 16 Maintenance and release decisions

**Review recommendation.** Accept the verified V2 engineering milestone for owner review subject to the risk register. A staging candidate needs a trusted environment, explicit test data, and the P0 owners and acceptance results. Production approval requires environment-specific evidence and named operational ownership.

**Table 17. Maintenance map**

| Maintainer task | Start here | Verification |
|---|---|---|
| Add a live workflow | frontend/src/app/live and frontend/src/features | Route, resource cancellation, persisted result and error states |
| Change domain rules | backend/src/modules and scopePolicy.ts | HTTP contracts, allowed and denied roles, versions and history |
| Change SQL | Numbered migration, mysql2 and data dictionary | Clean fixture and upgrade fixture, integrity and restore |
| Change asynchronous effects | Outbox processor, email adapter and worker | Retry, duplication and crash boundary |
| Maintain documentation | Markdown, source links and evidence in this package | Pinned source, traceability, report render and link checks |

Use the reproducible local commands in the [technical handover](15_TECHNICAL_HANDOVER.md). Begin extensions with one workflow, one owner scope and one return contract. Update documentation and acceptance coverage when a new rule changes prior behavior. Keep fictional demo behavior distinguishable from production until comparable live support exists.

**Table 18. Technical approval**

| Technical review approval | Entry |
|---|---|
| Supervisor and result | [Supervisor name] · [Disposition] |
| Conditions | [Required follow-up and proposed owners] |
| Date and signature | [Approval date] · [Signature] |

Source references E01–E15 in the [evidence index](16_EVIDENCE_INDEX.md).

<!-- page -->

## Appendix A Source and evidence references

The paths below are relative to the SalesDesk repository at `d6c714aaefa7158b2b3aa17d74d62aed4df82465`. Source anchors and sanitized extracts accompany the reports under `docs/project-report/`.

**Table 19. Principal sources for technical review**

| Evidence IDs | Main references |
|---|---|
| E01 and E14 | Git history from `d4fbe30` to `d6c714a`. `docs/v2/SECURITY_AND_RELEASE_CHECKLIST.md` records release and historical owner actions. |
| E02–E04 | `frontend/tests/`, `backend/tests/integration/acceptance.test.ts`, `frontend/tests/browser/review.mjs`. Retained frontend, backend and Chrome logs. |
| E05–E06 | Retained axe and browser capture artifacts. `backend/scripts/disposable-test.sh` for smoke and restore. |
| E07–E08 | `backend/tests/performance/leads100k.test.ts`, retained benchmark arrays and Vite build logs. |
| E09–E10 | `backend/src/app.ts`, `backend/src/worker.ts`, package manifests/lockfiles and dated audit output. |
| E11–E12 | `frontend/src/app/App.tsx`, `frontend/src/app/live/`, lead and deal route modules, `backend/prisma/migrations/`. |
| E13 | `backend/src/middleware/authMiddleware.ts`, `backend/src/policies/scopePolicy.ts`, outbox processor and `backend/docs/api.openapi.yaml`. |
| E15 | `frontend/Dockerfile`, `backend/Dockerfile`, `frontend/nginx.conf`, `docker-compose.yml`, `.github/workflows/ci.yml`. |

Source review used the [OWASP verification framework](https://asvs.owasp.org/), [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [Nielsen Norman Group usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) as evaluation references. The retained tests support the described review findings within their stated scope. The annexes provide the exact evidence inventory, requirements matrix, permission register and reproducible generation instructions.
