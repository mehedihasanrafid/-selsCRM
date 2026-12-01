# SalesDesk CRM V2 implementation tracker

Use the [release matrix](TEST_AND_PERFORMANCE_REPORT.md) for evidence. The [original audit](../SalesDesk_CRM_Full_Inspection_and_Improvement_Plan.md) and [backlog](../SalesDesk_CRM_Prioritized_Backlog.csv) remain historical references.

| Priority | Slice | Status | Evidence and remaining work |
|---|---|---|---|
| P0 SEC-01/02 | Secret and private artifact hygiene | PASS / BLOCKED | Active-tree untracking verified by path. Owner must rotate or revoke any issued credentials in history and review retained uploads. |
| P0 SEC-03 | Browser sessions and CSRF | PASS | MySQL-backed session bootstrap, password and CSRF rotation, revocation and expiry. |
| P0 SEC-04 | Authorization after ownership changes | PASS / NOT TESTED | Reassignment fixture covers linked tasks, meetings, lookup, search, notifications and CSV. Expand attachment reauthorization on ownership change, concurrent parent change and restore coverage. |
| P0 SEC-05/INF-01/02/03 | Fixtures, build, runtime and CI | PASS / NOT TESTED | Private fixtures, migrations, built API/worker and restore. Docker engine and remote CI gates remain open. |
| P0 | Close/reopen and identity integrity | PASS / NOT TESTED | Conversion retry, unknown vs zero amounts, actual close and stale versions verified. Reopen captures an explicit reason and preserves prior close in audit. Concurrent merge/restore and handoff follow. |
| P0 | Worker recovery and external delivery | NOT TESTED | SQL lease and reminder replay checks in place. Test process death between delivery and durable confirmation. |
| P1 | Live leads | PASS / NOT TESTED | Create/edit/detail, conversion, pagination, explicit page selection, atomic reassignment and scoped CSV. Expand saved-view/filter and conflict UI coverage. |
| P1 | Core sales | PASS / NOT TESTED | Company/contact creation, editing, org chart, contact merge, live attachments, deals Kanban + list view, deal editing, quotation builder sync, and keyboard/touch stage, close and reopen connected to live APIs. Won handoff and deeper browser matrix remain. |
| P1 | Sales operations | PASS / NOT TESTED | My Day, tasks, meetings, linked timeline, scoped activity feed, visual dashboard/report charts and 7 live `/reports` slices connected. Coaching, reviews, stage aging and forecast freezes remain. |
| P1 | Admin and import | PASS / NOT TESTED | Import wizard, notifications, profile, users/teams/targets, pipelines/stages, custom fields, automations, audit log, trash/restore and workspace settings connected with role guards. Extended browser reload/cross-role UI automation remains. |
| P1 INF-04 | Dependency audit | FAIL | Frontend has two moderate Router advisories. Server audit reported zero. A major Router upgrade needs a separate compatibility batch. |
| P1 | API performance | PASS / FAIL | 100k-lead list met the lab target. Multi-field global search still exceeds 500 ms p95. |
| P1 | Accessibility | PASS / NOT TESTED | Selected-route axe and responsive checks. Complete 200% zoom, assistive technology and wider state coverage. |
| P2 | Commercial configuration | NOT TESTED | Branding, locale/currency administration and review-only component gallery remain. |
