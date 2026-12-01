# Design system and UX

The live workspace retains navy and purple, sharp corners and compact surfaces. The semantic light and dark palette lives in src/styles/live.css and tailwind.config.js. Desktop navigation collapses. Mobile prioritizes My Day, Leads, Deals and Tasks, with secondary routes in More. [Original design specification](../../SalesDesk_CRM_Design_Starter_Kit/docs/SalesDesk_CRM_Full_UIUX_Design_Spec.md)

| Surface | Behavior |
|---|---|
| Shell and search | Role-aware navigation, theme, profile, sign out, scoped Ctrl/Cmd+K search. Native dialogs support Escape and focus containment. |
| Leads | Server search, filters, pagination and sorting, URL list context, per-user session view, explicit page selection and CSV. |
| Forms | Labels, pending feedback, field constraints and server errors. Deal stages use a keyboard- and touch-operable select. |
| Customers | Company and contact create/edit, company-linked contact creation, and scope-filtered contacts and deals from company detail. |
| Overview and work | Operational KPIs, stage counts, overdue-work link, Dhaka agenda and a linked timeline. |
| Import | File selection, mapping preview, confirmation, progress, and per-row results. |

Local captures under .review/screenshots use the pattern {baseline|v2}-{1440|1280|768|390}-{light|dark}-{route}.png. Both sets cover dashboard, My Day, leads, lead detail, deals, login, reports and import. Baseline uses fictional demo data and shows the deals board. V2 uses the fictional API fixture and shows the deals list. [Browser evidence](TEST_AND_PERFORMANCE_REPORT.md)

Column visibility, a preview drawer, manual 200% zoom, assistive technology, Bengali labels, slow/error states and live Kanban remain open.
