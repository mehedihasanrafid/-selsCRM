# Evidence index

Revision `d6c714aaefa7158b2b3aa17d74d62aed4df82465`. Relative links identify inspected repository paths. Historical `.review` files are named as local evidence and can be absent in a clean clone. Sanitized extracts are included below.

| ID | Claim area | Primary source or artifact | Corroboration and limit |
|---|---|---|---|
| E01 | Branch and implementation history | [Git before](evidence/git-before.txt), [change report](13_CHANGE_MANAGEMENT_REPORT.md) | Six original V2 commits from `bcec15a` to `d6c714a`. No additional source revisions. |
| E02 | Frontend unit assertions | [Unit fixtures](../../frontend/tests/), `.review/locked-web-unit-assertions.log` | [Sanitized markers](evidence/test-markers.md), 38 passed |
| E03 | HTTP and injected fixture scope | [Integration suite](../../backend/tests/integration/acceptance.test.ts), `.review/reopen-integration.log` | 23 passed under private MySQL. `2015487`, `e219a6f`, `0b49cb5`. |
| E04 | Protected live browser journeys | [Browser runner](../../frontend/tests/browser/review.mjs), `.review/reopen-browser.log` | [Sanitized markers](evidence/test-markers.md) and [screenshot inventory](08_UI_UX_AND_ACCESSIBILITY.md#selected-screenshot-evidence) |
| E05 | Responsive and selected axe scans | `.review/axe.json`, `.review/screenshots` | [Review counts](evidence/review-counts.json), [mobile](screenshots/10-v2-mobile-leads.png), [tablet](screenshots/12-v2-tablet-dashboard.png) |
| E06 | Smoke and recovery | [Fixture helper](../../backend/scripts/disposable-test.sh), `.review/production-smoke.log`, `.review/restore.log` | [Sanitized markers](evidence/test-markers.md). Synthetic storage and five table checksums. |
| E07 | List and search measurements | [Benchmark harness](../../backend/tests/performance/leads100k.test.ts), `.review/perf-before.log`, `.review/perf-after.log` | [Samples](evidence/benchmark-samples.json) and [recomputed result](11_PERFORMANCE_BENCHMARKS.md). |
| E08 | API/demo bundle and build | `.review/locked-web-build.log`, `.review/demo-build.log`, [lock versions](evidence/technology-versions.md) | API/dashboard resource observation in [review counts](evidence/review-counts.json). |
| E09 | Architecture and startup | [App](../../backend/src/app.ts#L20-L159), [worker](../../backend/src/worker.ts), [compose](../../docker-compose.yml) | `bcec15a`, `2015487`, stage/operator verification separate. |
| E10 | Dated dependency audit | `.review/final-web-audit.json`, `.review/server-audit.json` | Two moderate web and zero backend. [Sanitized audit counts](evidence/review-counts.json). |
| E11 | Live and demo boundaries | [App mode](../../frontend/src/app/App.tsx#L1-L37), [live workspace](../../frontend/src/app/live/LiveApp.tsx#L141-L367), [V2 design](../v2/DESIGN_SYSTEM_AND_UX.md) | `6b73afa`, `e219a6f`. Screen availability differs from API coverage. |
| E12 | Domain and schema | [Conversion](../../backend/src/modules/leads/leadsRoutes.ts#L878-L1265), [deal lifecycle](../../backend/src/modules/deals/pipelinesDealsRoutes.ts#L843-L1174), [schema](evidence/schema-inventory.md) | `2015487`, `0b49cb5`. [Live dashboard](screenshots/02-v2-dashboard.png). |
| E13 | Policy, jobs and API contracts | [Auth](../../backend/src/middleware/authMiddleware.ts#L36-L107), [scope](../../backend/src/policies/scopePolicy.ts#L38-L187), [processor](../../backend/src/jobs/outboxAndWorkerProcessor.ts#L375-L434), [route inventory](evidence/api-route-inventory.md) | Scope and retry implementation. Provider crash and broader coverage remain open. |
| E14 | Hygiene and owner controls | [V2 release checklist](../v2/SECURITY_AND_RELEASE_CHECKLIST.md), `bcec15a` | Current tree and historical exposure are distinct. This package never included historical contents. |
| E15 | Configuration and deploy gap | [Workflow](../../.github/workflows/ci.yml), [web image](../../frontend/Dockerfile), [Nginx](../../frontend/nginx.conf), [container view](diagrams/13-deployment.svg) | Staging topology and hosted execution remain untested. |

The package's `evidence/` directory holds only sanitized observations, route/schema/technology inventories and documentation verification. Full raw logs, database files and screenshot collection stay outside the report.

[Risk register](14_RISK_REGISTER_AND_ROADMAP.md) · [Reports and verification](README.md)
