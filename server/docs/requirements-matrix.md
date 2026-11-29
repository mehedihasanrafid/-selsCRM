# Requirements evidence and remaining acceptance

This replaces earlier blanket “Verified” claims. Passing a backend test does not certify every screen, deployment, or business edge case.

| Area | Evidence | Remaining acceptance |
| --- | --- | --- |
| Authentication and access | Login/session/CSRF/deactivation and owner scope integration tests; wrong password rejected in browser | Password reset by email is not implemented; earlier documentation claiming it was complete was incorrect |
| Lead lifecycle | Validation, uniqueness, reassignment version conflict, conversion/rollback tests; browser-created lead read directly from isolated MySQL | Full client UAT with actual workflows |
| Contacts/companies | Notes, optional identity clearing, merge relinking and custom field storage fixes | Large relation-picker search and all editing edge cases |
| Deals | Stage/lost reason/reopen tests; browser conversion opens real persisted deal | Full browser lead-to-won/lost/reopen sign-off |
| Lists/reports | Server pagination, full filtered stage summaries, report totals regression checks | Historical ownership/target/legacy timestamp reconciliation |
| Tasks/notifications | Parent permission reads, recipient dispatch checks, reminder schedule and competing-worker tests | Production SMTP and reminder timing through a real provider |
| Imports/exports | Real preview/import worker, CSV/XLSX checks, current permissions and filtered export tests | Larger real-world spreadsheet fixtures; binary XLS unsupported |
| Files | Bytes stored and authenticated download paths; backend attachment integration tests | Production persistent storage restore rehearsal |
| Demo | API envelopes, browser persistence, actual CSV parser and computed report tests | Demo is local-only; no live background email delivery |
| Deployment | Demo/API frontend builds and compiled backend start paths | Docker smoke, hosted HTTPS, real SMTP, backups and public deployment |

See `docs/DELIVERY_STATUS.md` for the latest actual test run counts. Historical November 25 findings remain useful context and are not all independently closed by this repair.
