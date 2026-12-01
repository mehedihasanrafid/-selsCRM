# Business rules and KPIs

An executive operates on owned records, a manager on assigned and managed teams, and an admin on organization records subject to endpoint policy. Linked work needs assignment scope and current parent access. Lead reassignment checks the destination owner and record version. Bulk changes verify every selected row before making any write. CSV download reapplies filters to current scope. [Server permissions](../../server/docs/permissions.md)

Qualification details may remain unknown. The server normalizes identity and checks the registry before writing. Conversion runs in a transaction and can create a deal. Retry returns the existing conversion after rechecking access. Open opportunities may have unknown money or expected close dates. Zero is valid. Terminal state derives from configured flags. Won requires final value and records actual close time. Lost requires a reason and records actual close time. Deal changes require current versions. Admins reopening to an open stage must state a reason. Stage history stores the reason and the audit retains the prior close time, amount and attribution. [API contract](../../server/docs/api.openapi.yaml)

My Day exposes authorized agenda items and overdue work. Reps can schedule or complete work and log contact. Managers can review overdue work and pipeline, inspect lead sources and reassign leads where permitted. Weekly coaching outcomes, handoff approvals and historical forecasts remain pending.

## Reporting

Windows follow Asia/Dhaka. SQL uses inclusive start and exclusive end for period facts. Date-only fields remain calendar dates. Scope and terminal state use current values and exclude soft-deleted records. Reopening or reassigning can change previously viewed reports.

| Measure | Definition |
|---|---|
| New leads | Count visible active leads created in the period. Zero is valid. |
| New leads by source | Group that cohort by stored source. Drill-down carries period and source. |
| Booked value and won count | Sum known final amounts and count visible deals currently won with actual close in the period. Zero is valid. Represents bookings. |
| Open pipeline | Current visible nonterminal deals. Sum known amounts and report unvalued count separately. |
| Overdue tasks | Current authorized unfinished tasks due before now. |
| Target attainment | Booked value divided by matching monthly target total, rounded to a whole percent. Uses existing monthly rows for active non-admin users. Absent, zero and unsupported periods show N/A. |
| Historical forecast accuracy | N/A until frozen forecasts and final actuals exist. |

MySQL DECIMAL and decimal strings preserve two fractional digits. Excess scale is rejected. Legacy zero values remain known zero because their original intent cannot be inferred. Snapshot stage counts do not measure conversion. Response SLA, lead-to-customer cohorts, retention, and historical forecast coverage need event data or additional policy.
