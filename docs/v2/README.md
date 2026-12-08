# SalesDesk CRM V2 — Documentation Hub

Welcome to the complete, up-to-date documentation set for **SalesDesk CRM V2** (`docs/v2/`).

| Document | Audience | Contents |
|---|---|---|
| [BOSS_PROJECT_BRIEF.md](BOSS_PROJECT_BRIEF.md) | Management / Stakeholders | Executive overview, how V2 works, feature summary, tech stack, repository tree, and readiness status. |
| [PROJECT_STATUS_REPORT.md](PROJECT_STATUS_REPORT.md) / [.txt](PROJECT_STATUS_REPORT.txt) | Management / Engineering | Complete standalone full-read handover report (both rich Markdown with diagrams and pure plain-text `.txt` for Notepad/email/WhatsApp). |
| [FEATURES_AND_WORKFLOWS.md](FEATURES_AND_WORKFLOWS.md) | Product / Business / QA | Every live V2 feature listed one by one plus step-by-step user workflows & role use cases. |
| [MYSQL_SCHEMA_AND_ERD.md](MYSQL_SCHEMA_AND_ERD.md) | Engineering / DBA | Full MySQL 8 schema reference (all 33 domain tables + `_schema_migrations`), 2 Mermaid ERD diagrams, keys, indexes, and backup checks. |
| [ARCHITECTURE_AND_API.md](ARCHITECTURE_AND_API.md) | Engineering | System architecture diagram, frontend 19-route map, backend 12 modules, full 97-endpoint REST API summary, auth/CSRF, and SQL outbox worker. |
| [BUSINESS_RULES_AND_KPIS.md](BUSINESS_RULES_AND_KPIS.md) | Product / Analytics / QA | RBAC scoping, `+880`/email identity rules, lead conversion, deal close/reopen/quote rules, import/attachment policies, and exact KPI/report formulas. |
| [DESIGN_SYSTEM_AND_UX.md](DESIGN_SYSTEM_AND_UX.md) | Design / Frontend | Light/Dark theme architecture, navigation shell, SVG charts, Deals Kanban, Weekly Meetings Grid, portaled modal styling, and accessibility status. |
| [IMPLEMENTATION_TRACKER.md](IMPLEMENTATION_TRACKER.md) | Engineering / PM | Priority-by-priority completion status across all V2 slices and remaining pre-production items. |
| [TEST_AND_PERFORMANCE_REPORT.md](TEST_AND_PERFORMANCE_REPORT.md) | QA / Engineering | Automated test counts (38 frontend + 23 backend), cross-role smoke, clean-package smoke, 100k-lead benchmarks, and restore verification. |
| [SECURITY_AND_RELEASE_CHECKLIST.md](SECURITY_AND_RELEASE_CHECKLIST.md) | Security / DevOps | Built-in security controls, role boundaries, clean package hygiene, and open production release gates. |
| [REVIEW_HANDOFF.md](REVIEW_HANDOFF.md) | Reviewers / Operators | Quick-start preview commands, sample CSV walkthrough (`demo_leads_import.csv`), commit milestones, and inspection commands. |
| [BASELINE.md](BASELINE.md) | Engineering / Auditors | Verified baseline (`d4fbe30`) through final V2 evolution (`9c46dcd`) and standalone clean export summary. |

### Visual Architecture Diagrams (`docs/v2/diagrams/`)
- [System Architecture](diagrams/system-architecture.jpg)
- [MySQL 8 Entity Relationship Diagram](diagrams/mysql-erd.jpg)
- [Authentication, Session & CSRF Lifecycle](diagrams/auth-csrf-lifecycle.jpg)
