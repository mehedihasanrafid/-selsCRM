# CRM domain and business processes

## Sales and customer semantics

| Concept | Observed meaning | Interpretation limit |
|---|---|---|
| Lead management | Initial sales record, owner, stage of qualification, source and activity | Prospect need not have a canonical company yet |
| Canonical contact | Lasting identity for a person and organizational relationship | A contact is not a completed sale |
| Company | Organization associated with contacts and opportunities | Customer, prospect and segmentation labels do not define billing state |
| Deal and pipeline | Opportunity in a configured track and stage | A pipeline view is current open work |
| Funnel | Analytical distribution or conversion of comparable cohorts | Stage counts or ratios alone cannot show individual transitions |
| Revenue | Booked value based on currently won deals and actual close | No invoicing, collection or accounting ledger |
| Forecast | Projection using open deals, value, expected date and probability | No frozen snapshots, confidence intervals or measured accuracy |
| Operational CRM | Capture, assignment, follow-up, conversion and execution | Live UI deliberately narrower than browser demo |
| Analytical CRM | Pipeline, activities, sources, period figures and targets | Current ownership/state can change historical results |
| Data stewardship | Role-based access, canonical identity, private files, audited changes | Physical deletion, revocation, monitoring and owner decisions need operational controls |

## Lifecycle details

Lead status is one of New, Contacted, Qualified or Unqualified. The API supports explicit qualification and unqualification as well as validated details updates. A qualified lead is eligible for conversion. Unqualification reasons include Price, Competitor, No Budget, No Response and Other. Conversion also records a separate timestamp and entity links. The API can skip contact or company creation when explicitly requested. The live form follows the default contact and company path with an optional deal.

Deals can move among open stages in the same pipeline. Admin-only terminal transitions permit valid won/lost moves and reasoned reopening. History records the actual change. Current-state reports can change after terminal corrections even when historical audit entries remain. A soft-deleted business record is generally excluded from views. Restore and purge remain separately gated operations.

## Invariants and failure modes

| Process | Guard and data transition | Failure or recovery |
|---|---|---|
| Capture | Normalize identity and transactionally reserve registry key | Invalid phone/email or duplicate. Out-of-scope duplicate feedback is redacted. |
| Qualification | Set qualified status or supported unqualification reason | Unsupported reason rejected. The user can revisit a lead. |
| Conversion | Lock lead, check scope, qualification and existing conversion. Apply optional contact/company/deal links. | Conflict or unavailable related record aborts writes. Existing scoped conversion returns persisted links. |
| Assignment | Manager/admin and active permitted owner. Version and current owner checks in write scope. | Stale version returns 409. Bulk versions are checked within one transaction. |
| Opportunity | Stage must be in pipeline. Terminal behavior follows flags. | Invalid transition or stage rejected. |
| Close | Won amount or loss reason. Actual close, affiliation and value snapshot written. | Missing amount or reason fails validation. |
| Reopen | Admin, current version and nonblank reason. History and prior closure details audited. | Stale version conflict. Current won aggregates can decrease when reopened. |
| Work | Assignee or meeting owner plus linked current parent. UTC due instant uses local date/time. | Unauthorized linked parent hidden. Reminder replay checks schedule version. |
| Import | Preview and mapping, job confirmation and per-row outcomes | Invalid rows remain visible as errors. Completed row work can be reused on retry. |
| Export | Request approved type, reconstruct filtered rows at download | Former scope yields no stale records. Job ownership rules can deny download entirely. |

Contact merge, pipeline admin, target changes and audit/trash operations exist at API level. Some were only exercised by HTTP cases. Direct workflow artifacts cover the live customer creation and related-record views. A customer conversion or retention measure would need a defined cohort, customer event and treatment of reopened or reversed bookings.

[Lead process](diagrams/06-lead-business.svg) · [Conversion sequence](diagrams/10-conversion.svg) · [Deal lifecycle](diagrams/07-deal-state.svg) · [Close and reopen](diagrams/11-close-reopen.svg)
