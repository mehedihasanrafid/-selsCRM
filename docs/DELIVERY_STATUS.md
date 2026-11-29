# Delivery status — 29 November 2026

The standalone demo build is prepared. Full production delivery is not yet signed off.

## Verified in this repair

- Frontend: 41 logic tests pass; demo and API production builds pass.
- Backend: 28 integration tests pass against an isolated MySQL instance on port 33419. Backend TypeScript build passes and the compiled API starts.
- Browser demo lead survives a full reload. API mode rejects a wrong password. A browser-created live lead was read directly from the isolated MySQL database, then qualified and converted into real linked records.
- Small Demo badge, one demo JSON download in Settings, reduced funnel/source chart spacing. Original funnel SVG and toggle retained; toggle checked in browser.
- Root and backend npm audits reported zero known vulnerabilities after frontend dependency updates. This is registry evidence, not a complete security audit.
- No existing application database reset, seed, migration or deletion was performed.

## What changed

Frontend providers now separate persistent browser demo state from authenticated API state. Real API mutations are awaited. Lists, search, dashboard, reports, CSV exports, import preview/jobs and file operations use server routes in live mode. Demo fixtures use API response envelopes and browser file persistence. Detail URLs load independently of the list page.

Backend fixes cover contact/company edits, identity clearing, conversion custom-field rollback/storage, task and notification parent permissions, export permission revalidation, CSV/XLSX parsing, reminders and outbox concurrency, SMTP error handling, UTC sessions, packaged builds and safe development initialization. Environment/runtime files are ignored and must be untracked while kept on disk.

## Remaining work, in order

1. Performance: the fresh 100,018-lead benchmark observed list p95 1,818.5 ms and dashboard p95 2,305.5 ms on the temporary 256 MB MySQL instance while other tests were running. Dashboard exceeds the 2,000 ms test target. Profile query plans and verify again under controlled load; do not claim the performance requirement passed.
2. Finish acceptance gaps: historical reporting/legacy timestamp reconciliation; large relation lookup search; complete browser lead-to-won/lost/reopen, attachments and all-role UAT. Some API mutations still allow omitted optimistic versions. Email password reset is absent despite older documentation claims. Confirm the required recovery workflow and implement it before promising it.
3. Implement/verify expired file-artifact cleanup and the operational retention schedule. Demo automations are local configuration, not a persistent email scheduler. Binary BIFF XLS is unsupported; use CSV/XLSX.
4. Run Docker image/Compose smoke checks on a Docker host. Validate real SMTP delivery/retries, website integration, HTTPS/cookies, private persistent files and a backup/restore rehearsal on the selected deployment environment.
5. Publish the demo/live environment only after choosing the hosting account and production configuration. No GitHub push or public deployment was performed. Rotate any actual secrets previously committed to Git; untracking does not remove history.

## How it works

Demo: UI → DemoCRMProvider → API-shaped sample responses + localStorage snapshot / IndexedDB. Changes stay in the same browser and origin.

Live: UI → ApiCRMProvider → credential/CSRF HTTP client → Express access and validation rules → MySQL transaction. A separate worker drains durable background jobs. A success toast alone is not database verification.
