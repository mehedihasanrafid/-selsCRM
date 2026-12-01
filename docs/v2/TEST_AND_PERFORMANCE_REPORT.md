# Test and performance report

Evidence from 1 December 2026. Linux x86_64, Node 24.17.0, npm 11.13.0, MySQL 8.0.46, Chrome 156.0.8078.79, Playwright Core 1.65.1 and axe-core 4.14.1. Verification installed both npm lockfiles with `npm ci` into `.review/install/`. Frontend and backend commands below were run in the corresponding copied workspace with V2 sources.

| Command | Status | Result |
|---|---|---|
| `npm ci` at root and in `server` | PASS | Both locked installs usable. |
| `npm test` and `npm run build` at root | PASS | Six passing files (38 individual passes). Both API and demo production builds passed after connecting live charts, Deals Kanban/quotations, attachments, contact merge, org chart, and admin workspaces. |
| `npm run typecheck` and `npm run build` in `server` | PASS | Type check and API/worker artifacts. |
| `bash server/scripts/disposable-test.sh test` | PASS | 23 HTTP integration tests cover role scope, conversion, concurrency, work, import/export, file policies, reminders and account lifecycle. |
| Live preview cross-role endpoint smoke (`127.0.0.1:4001` & `5173`) | PASS | Verified all 11 newly wired live endpoints (`/reports`, `/activities`, `/users`, `/teams`, `/targets`, `/pipelines`, `/custom-fields`, `/automations`, `/audit`, `/trash`, `/settings`), executive 403 rejection on admin endpoints, and HTTP 200 frontend serving. |
| Disposable DB guard probe | PASS | Rejected an unrelated DB name before any connection. |
| `bash server/scripts/disposable-test.sh smoke` | PASS | Built API readiness and OpenAPI, worker liveness, graceful stop against a disposable fixture in production mode. |
| `bash server/scripts/disposable-test.sh restore` | PASS | Five table checksums and attachment directory equivalence. |
| `bash server/scripts/disposable-test.sh perf` | PASS / FAIL | Harness passed. Lead list met target, global search missed target. |
| `REVIEW_API_PORT=43203 node tests/browser/review.mjs --locked` | PASS | Local API/browser smoke, including company and contact creation and editing, linked directory navigation, and a persisted close and reopen. |
| `npm audit --json` at root and in server | FAIL / PASS | Frontend fell from four findings to two moderate findings (`react-router`, `react-router-dom`) after Vite moved from 5.4.21 to 6.4.6. Server audit reported zero. Raw output under `.review/`. |
| Docker smoke, remote CI, full assistive technology and field vitals | NOT TESTED | Docker unavailable. Remaining checks require their corresponding environment. |

## Regression coverage

| ID | Status | Evidence or remaining coverage |
|---|---|---|
| E01 | PASS | Browser login/failure, reload, logout, protected direct link. Integration covers CSRF, rotation, revocation and expiry. |
| E02 | PASS | Representative admin, manager, executive scope and out-of-scope mutations. |
| E03 | PASS | Live create, edit and reload. Integration covers duplicate identity, bad input and atomic writes. |
| E04 | PASS / NOT TESTED | Over 100 rows and stable paging verified. Saved-view and selection permutations need more browser coverage. |
| E05 | PASS | Browser conversion and API retry and authorization tests. |
| E06 | PASS / NOT TESTED | Browser configured-stage move and API rejection. Full touch and keyboard journey pending. |
| E07 | PASS / NOT TESTED | Actual close, exact decimal, stale versions, explicit reopen reason and prior-close audit. Handoff task and reminder behavior after reopen remain open. |
| E08 | PASS / NOT TESTED | Task create/complete/reopen, meeting outcome persists, zone and reminder behavior checked. Multi-week calendar edge cases remain. |
| E09 | PASS | Reassigned lead denied after scope change, including related work, search, notifications and CSV. Wider entity scope still pending. |
| E10 | PASS / NOT TESTED | Server scope and period-based dashboard checks. SQL reconciliation for all KPI slices and exports remains. |
| E11 | PASS / NOT TESTED | Browser import with empty header, valid/error rows and failed-row result. Broader mapping/retry crash tests remain. |
| E12 | PASS / NOT TESTED | Integration tests cover file/session policy. Full reassignment matrix remains. |
| E13 | PASS / NOT TESTED | Deactivation, reassignment and trash baseline exercised in integration. Full UI and dependency combinations remain. |
| E14 | PASS / NOT TESTED | Separate build inputs and live negative auth. Extended network, forbidden and conflict-state browser matrix remains. |
| E15 | PASS / NOT TESTED | Production-mode built artifact smoke. Docker and remote CI remain. |
| E16 | PASS / NOT TESTED | Selected-route axe, 4 widths, both themes, keyboard search/Escape. Manual 200% zoom, screen reader and more interactive states remain. |
| E17 | PASS / FAIL | Scoped pages under lab goal. Search misses lab goal. |
| E18 | PASS / NOT TESTED | Reminder reschedule/replay tests pass. Crash at external delivery boundary remains. |
| E19 | PASS / NOT TESTED | UI exposes unavailable forecasts and targets. Frozen forecast lifecycle still pending. |
| E20 | PASS | Restored synthetic SQL fixture and attachment directory. |

## Lab performance

One local process, synthetic 100,018 active leads, one sequential request at a time, no explicit warmup or cache reset. Twenty authenticated list requests at page size 25 with New status and page 1–10 repeated, twenty global searches for Software, and ten dashboard requests. Zero HTTP errors. Results compare the working branch before and after the lead page SQL change, measured before the final browser pass. p50 uses the upper middle sorted sample. p95 uses nearest rank. Logs are `.review/perf-before.log` and `.review/perf-after.log`.

| Endpoint | Before p50 / p95 | After p50 / p95 | Goal |
|---|---:|---:|---|
| Lead list | 948.2 / 1,017.0 ms | 23.2 / 48.0 ms | PASS p95 ≤300 ms |
| Global search | 903.6 / 931.7 ms | 898.0 / 955.4 ms | FAIL p95 ≤500 ms |
| Dashboard | See raw log / 392.2 ms | See raw log / 214.5 ms | Lab observation |

The backend harness uses a looser threshold than the product search target. A scoped explain selected `idx_leads_owner_del_created`. Further optimization should use representative workspace filters, measured plans and authorization checks. Chrome loaded 70,725 gzip bytes of JavaScript on a direct authenticated dashboard visit and issued two API reads (session and dashboard). The baseline eager build was 167.37 kB gzip with the earlier locally installed dependency tree. The benchmark is lab evidence. Field vitals remain unmeasured.

## Browser reproduction

Follow the fixture setup in the [handoff](REVIEW_HANDOFF.md). For the runner, start a private preview with `APP_ORIGIN=http://127.0.0.1:5187` and a fresh fixture. Store only that throwaway password in `.review/fixture-password` with mode 600. Install browser test tools separately from the app lockfile.

```bash
npm install --prefix .review/browser --no-save playwright-core@1.65.1 axe-core@4.14.1
npm run build
REVIEW_API_PORT=4001 node tests/browser/review.mjs
```

Chrome runs on localhost with requests to external origins blocked. Captures use fictional data at 1440×900, 1280×800, 768×1024 and 390×844 in both themes. Axe found zero violations in 14 automated scans across seven signed-in routes in both themes at 1440 px. Reports are at `.review/axe.json`. The comparison baseline used a local pre-change build, whose reproduction requires the recorded base checkout and build tools. See [screenshot index](DESIGN_SYSTEM_AND_UX.md).
