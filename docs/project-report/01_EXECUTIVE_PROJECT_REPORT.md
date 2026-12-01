# SalesDesk CRM V2 Executive Project Report

**Engineering review and supervisor decision**

**Table 1. Document control**

| Document control | Value |
|---|---|
| Organization | [Organization name] |
| Prepared by | [Prepared by] |
| Designation | [Designation] |
| Supervisor | [Supervisor name] |
| Version and date | 1.0 · 1 December 2026 |
| Review branch | feature/salesdesk-crm-v2 |
| Reviewed revision | d6c714aaefa7158b2b3aa17d74d62aed4df82465 |
| Distribution | Project supervisor, employer and technical lead |
| Recommended disposition | Accept for engineering review. Defer staging and production approval. |

SalesDesk is a single-company B2B sales workspace. This report evaluates the V2 implementation and its evidence so the supervisor can determine whether to accept the engineering milestone and authorize the remaining release work.

<!-- page -->

## 1 Review summary

V2 delivers a persistent sales workflow on a dedicated local branch. Representatives can capture and qualify leads, convert them into canonical customer records and an opportunity, and follow the opportunity through closing. Managers can review scoped work and reassign records. Administrators can reopen deals with a stated reason and retain prior close details in the audit. The application still has unresolved release controls and workflow gaps.

**Decision requested.** Accept the implemented engineering milestone for review. Authorize controlled staging only after credential remediation, authorization testing and deployment verification have named owners and recorded evidence. Production requires a separate approval.

**Table 2. Contents**

| Section | Topic | Page |
|---|---|---:|
| 1 | Review summary | 2 |
| 2 | Business problem, objectives and scope | 3 |
| 3 | Delivered functionality and value | 4 |
| 4 | Verification and performance | 5 |
| 5 | Release conditions and supervisor decision | 6 |

The assessment reconciles the checked-out source, SQL migrations, endpoint declarations, local test artifacts and selected fictional screenshots. Runtime evidence comes from the preserved V2 review runs. The documentation review did not connect to a database or deploy the application. All reported timings are laboratory observations.

**Table 3. Approval scope**

| Scope of approval | Assessment |
|---|---|
| Owner review | Evidence available for the exact V2 branch |
| Controlled staging | Pending P0 controls and an environment-specific smoke test |
| Production | Pending security, operations and supervisor approval |

Sources E01–E07 and E09 in the accompanying [evidence index](16_EVIDENCE_INDEX.md).

<!-- page -->

## 2 Business problem objectives and scope

Sales representatives need an accountable next action for each prospect, a consistent record after handoff, and a reliable way to locate customer history. Managers need a scoped picture of pipeline and overdue work. Administrators need protected accounts, traceable changes and a repeatable recovery process.

**Table 4. Business objectives and outcomes**

| Objective | What V2 delivers | Business outcome |
|---|---|---|
| Preserve the customer relationship | Shared lead, contact and company identities at conversion | Records remain linked when an opportunity is opened |
| Establish accountability | Named record owner, team scope, work assignments and timely follow-up | Managers can distinguish ownership from daily task execution |
| Make bookings explainable | Configured stages, actual close time, exact BDT amounts and reopen audit | Management can trace a change without calling booked value cash or invoiced revenue |
| Reduce exposure | Real server sessions, current owner checks, private attachments and reevaluated exports | Ownership changes affect what the former owner can retrieve |
| Keep delivery repeatable | Locked builds, a standalone worker and disposable local checks | Engineers can reproduce core behavior without production data |

The target remains a single company with multiple sales teams. The live workspace and browser-local demo are separate build modes. Billing, invoicing, multi-tenant isolation, forecast calibration and end-to-end customer onboarding are outside the delivered milestone. Some backend capabilities and fuller demo screens still need live screens.

Sources E01, E11, E12 and E14 in the accompanying [evidence index](16_EVIDENCE_INDEX.md).

<!-- page -->

## 3 Delivered functionality and value

**Table 5. Delivered workflows**

| Workflow | Verified delivery | Supervisor review focus |
|---|---|---|
| Leads and contacts | Live creation, edits, qualification, linking and conversion | Duplicate and stale-write feedback |
| Deals | Scoped list, configured stages, close and audit-backed reopen | Amount, actual close and reason |
| Daily work | Tasks, meetings, outcomes and My Day | Dhaka dates and linked-record access |
| Administration support | Profile, notifications, import preview and result, scoped lead CSV | Invalid input, save feedback and exposure after ownership changes |
| Analytics | Current pipeline, period bookings, lead sources and overdue work | Scope, period and distinction between snapshot and period facts |

![Figure 1. V2 live dashboard with fictional data. The screen distinguishes current pipeline and overdue work from leads and bookings in the selected period.](screenshots/02-v2-dashboard.png)

The dashboard supports operational review. It does not substantiate revenue growth, higher conversion, or time saved in production. Those outcomes require deployment and a baseline from actual business use.

<!-- page -->

## 4 Verification and performance

**Table 6. Quality results**

| Verification area | Status | Evidence recovered |
|---|---|---|
| Frontend and build | PASS | 38 individual assertions and successful API and demo Vite builds |
| Backend integration | PASS | 23 cases on disposable MySQL |
| Live browser flows | PASS | Authentication, sales through reopen, customer edits, work and mapped import |
| Accessibility | PARTIAL | Zero findings in 14 selected desktop axe scans. Assistive technology and full manual coverage remain open. |
| Runtime and recovery | PARTIAL | API, worker and database readiness on a fixture. Restore compared five SQL checksums and a storage directory. Docker and production recovery remain untested. |
| Dependencies | FAIL | Dated root audit still reported two moderate Router results. Server audit reported zero. |

**Table 7. Performance observations**

| Metric | Before | After | Assessment |
|---|---:|---:|---|
| Lead list p95 | 1,017.0 ms | 48.0 ms | PASS against 300 ms target |
| Global search p95 | 931.7 ms | 955.4 ms | FAIL against 500 ms target |
| Authenticated dashboard JavaScript | 167.37 kB gzip eager-build observation | 70.7 kB gzip across three loaded chunks | Directional comparison across different build inputs |

The database tests used 100,018 active fictional leads and sequential local HTTP requests, with no explicit warmup. Database cache state and production concurrency were not controlled. The bundle observations represent different build configurations. Neither set establishes a production capacity limit.

Sources E02–E10. The standalone [technical report](02_TECHNICAL_ENGINEERING_REPORT.md) explains timing definitions, measurement limitations and the search bottleneck.

<!-- page -->

## 5 Release conditions and supervisor decision

**Table 8. Release conditions**

| Priority | Required outcome | Proposed accountable role |
|---|---|---|
| P0 | Revoke or rotate any issued credentials represented in history and assess prior file exposure | System owner and security lead |
| P0 | Test current-scope stale attachments, linked restore and concurrent ownership or close transitions | Backend lead and QA |
| P0 | Verify worker crash recovery at delivery boundary and run staging build, migration, TLS, restore and rollback checks | Platform lead |
| P1 | Reproduce and improve scoped search latency. Resolve Router findings and reconcile OpenAPI contracts. | Technical lead |
| P1 | Deliver won handoff, live administration, historical forecasting inputs and accessibility verification | Product, frontend and QA |
| P2 | Review configurable branding, locale and additional workflow templates after stability gates | Product owner |

**Supervisor approval**

**Table 9. Supervisor decision**

| Decision record | Entry |
|---|---|
| Supervisor | [Supervisor name] |
| Disposition | ☐ Accept engineering milestone  ☐ Return for changes |
| Environment authorization | ☐ Owner review only  ☐ Approve validation in staging after conditions |
| Conditions and follow-up owners | [Enter review conditions] |
| Approval date | [Approval date] |
| Signature | [Signature] |

An accepted owner review records the evaluated revision and follow-up work. Production authorization requires a separate readiness decision and evidence against the remaining controls.

Supporting references [Acceptance checklist](17_SUPERVISOR_ACCEPTANCE_CHECKLIST.md) · [Risk register](14_RISK_REGISTER_AND_ROADMAP.md).
