# Testing and quality assurance

Verification in this package means the documentation reviewer read and reconciled retained execution artifacts against their source. No prior test was counted as a new execution. PASS applies to the explicitly exercised criterion. PARTIAL, FAIL, NOT TESTED, BLOCKED and NOT APPLICABLE identify incomplete, failed, unrun, externally blocked or out-of-scope criteria.

| Category | Objective and method | Environment | Result | Evidence and limitation |
|---|---|---|---|---|
| Unit | Date, calendar, dashboard, lead validation/views and tasks via Node test files | Locked Node checkout | PASS | E02 · 38 individual assertions. No code coverage percentage. |
| Backend | HTTP behavior, live SQL and role fixture via Vitest/Supertest | Fresh MySQL 8.0.46 fixture | PASS | E03 · 23 tests. Shared suite order covers representative business cases. |
| Security regressions | Session, forged client role, CSRF, object scope, file and export assertions | Same MySQL fixture | PARTIAL | E03 · Known cases pass. Broader reassignment, linked restore and concurrency coverage pending. |
| Browser E2E | Login/reload/logout, lead to close and reopen, customer and work changes, mapped import | Chrome and Playwright, built UI and private API | PASS | E04 · Targeted journeys. Historical run, test-only account. |
| Responsive | Load eight priority routes in four widths and both themes | 1440, 1280, 768 and 390 px | PASS for selected routes | E04–E05 · Overflow check and captures. |
| Accessibility | Scoped WCAG tag selection in axe | Seven signed-in routes × two themes, desktop | PARTIAL | E05 · Zero findings in 14 scans. Assistive technology, focus continuity, zoom and dynamic states untested. |
| Build | Compile and bundle API and demo and backend artifacts | Locked dependency installs | PASS | E08 · Built outputs observed. UI/worker deployment elsewhere unverified. |
| Startup smoke | Start production-mode API and worker with readiness and OpenAPI checks | Private MySQL and capture-only mail | PASS | E06 · Build path and DB happy path. |
| Backup/restore | Dump SQL, restore alternate database and compare five table checksums and recursive storage tree | Synthetic fixture | PASS | E06 · Helper verifies a sample. Recovery time, real storage volumes and RPO unmeasured. |
| Performance | List/search/dashboard sample distributions | 100,018 active synthetic leads | PARTIAL | E07 · List met 300 ms, search failed 500 ms. No production capacity inference. |
| Dependency audit | Read dated npm audit from both trees | Locked baseline and V2 manifests | FAIL for clean gate | E10 · Two moderate frontend results. Backend report zero. |
| CI/container | Run configured pipeline and smoke images | Intended hosted/local container environment | NOT TESTED | E15 · Workflow and Dockerfiles only. |
| Provider crash boundary | Stop processing after external delivery and restart | Capture/sandbox environment needed | NOT TESTED | E13 · Ordinary retries tested. Duplicate reconciliation pending. |
| Production secret controls | Confirm issuance, owner rotation/revocation and access review | Owner-managed | BLOCKED | E14 · No historical contents inspected for the package. |
| Multi-tenant isolation | Verify tenant access partition | Product is single-company | NOT APPLICABLE | Team scope is applicable and tested separately. |

[Sanitized test markers](evidence/test-markers.md) · [Recorded counters](evidence/review-counts.json) · [Evidence index](16_EVIDENCE_INDEX.md)

## Commands used by V2 review

Run new execution only in an approved disposable environment. The server helper provisions MySQL and storage and refuses unsafe seed/test targets. Original shell wrappers used locked copies under `.review/install/`.

```bash
npm --prefix frontend ci
npm --prefix frontend test
npm --prefix frontend run build
npm --prefix backend ci
npm --prefix backend run typecheck
npm --prefix backend run build
bash backend/scripts/disposable-test.sh test
bash backend/scripts/disposable-test.sh smoke
bash backend/scripts/disposable-test.sh restore
bash backend/scripts/disposable-test.sh perf
```

The browser runner requires a fresh private preview, designated loopback port and test-only password file with restrictive ownership. Use the setup and test dependency constraints in the V2 report. [Browser reproduction](../v2/TEST_AND_PERFORMANCE_REPORT.md#browser-reproduction)
