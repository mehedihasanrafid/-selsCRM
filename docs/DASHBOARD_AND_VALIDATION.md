# Dashboard, agenda and lead save rules

These frontend rules use the existing CRM provider, persistence and owner scopes. No backend or authentication changes are included.

## Dashboard

- New leads means leads created in the selected calendar period, regardless of current status. Periods and comparisons use Asia/Dhaka.
- Won counts and revenue use the pipeline stage's `isWon` flag and an actual `closedAt` or recorded won-stage history date. Expected close dates are not actual win dates. Records without reliable win dates are reported separately.
- Open deals, the funnel and overdue tasks are current snapshots. Their labels make this explicit when a historical period is selected.
- The Sales Funnel is restored from Antigravity’s original frontend: the original four-stage SVG, title, sizing, role-based Design Board figures and Design Board/Live Kanban toggle. Design Board is the original demonstration view; Live Kanban uses the original seed-stage grouping. This restoration does not change the separate calculated dashboard KPI cards or the calendar popup.
- Sources, recent records and team performance use the selected period and existing visible-record scope.
- Targets sum `targetThisMonth` for active, visible users other than admins. The current month's won revenue supplies achievement. Historical targets are unavailable because the current data model stores no target history.
- Zero records remain zero. Invalid or incomplete timestamps are not guessed.

## Agenda and task deadlines

- My Day follows today's Bangladesh date until another date is selected. The picker, previous/next and Today controls work across month/year boundaries.
- Shared calendar popups provide a month grid, month/year selectors, Today, and Clear for optional dates. Arrow keys, Home/End and Page Up/Down move calendar focus; Enter selects, and Escape closes. Date limits disable unavailable days. Popups stay inside the viewport and above form dialogs. Tasks, meetings, expected deal close dates, lead date ranges and custom date fields use this picker.
- Tasks and non-cancelled meetings are filtered by the selected date and sorted by their actual clock time. Completed entries remain visible on their scheduled date.
- Overdue tasks show all unfinished tasks whose actual deadline has passed, independently of the agenda date.
- Date/time fields are shared by task creation from Tasks, My Day and lead details. Editing a task also updates both its date and time.
- New and edited tasks store a calendar date plus a 24-hour `HH:mm` time. Older labels such as `Today, 4:00 PM` are read using their clock time and stored date; the word Today never overrides the date.
- Displayed status refreshes every 30 seconds and when returning to the app. Completed tasks remain completed. Existing persisted seed data is not rewritten in bulk.
- New activity timestamps store ISO instants; activity screens format them in Bangladesh time. Legacy timestamps with an explicit year remain supported.

## Lead saves

- Create and edit validate required identity fields, Bangladesh phone format, optional email, source and non-negative budget. Creation additionally requires an active owner; reassigned owners must be active.
- Supported local and international Bangladesh phone spellings normalize to `+880...`; email comparison trims whitespace and ignores case.
- Duplicate phone or email checks cover both leads and contacts. A failed save keeps the form open and creates no lead, activity, audit entry or success message.
- Editing excludes the current lead. Unchanged identities on older/converted records remain editable even if a contact already has the same identity; changes to another record's phone/email are blocked.
- Custom fields are validated when submitted: required fields, finite numbers, valid dates and configured dropdown options. Zero and unchecked boolean values are valid.

## Verification

Run `npm --prefix frontend test` for dashboard totals/scopes, Bangladesh dates/deadlines, lead saves and the existing saved-view filters. Run `npm --prefix frontend run build` for TypeScript and the production build.
