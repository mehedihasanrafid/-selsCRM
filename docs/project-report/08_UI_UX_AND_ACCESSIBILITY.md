# UI UX and accessibility

The live shell uses a navy sidebar, semantic surface and text tokens, restrained purple emphasis, collapsing desktop navigation and a five-action mobile navbar with a More dialog. Theme styles live in [live.css](../../frontend/src/styles/live.css). Shared controls and [Modal](../../frontend/src/shared/ui/Modal.tsx) coexist with domain components. `App.tsx` and lazy routes split builds and permit individual workspaces to load on demand.

| Heuristic or accessibility area | Evidence | Residual check |
|---|---|---|
| System status and errors | Loading, error, empty and pending feedback with field labels and messages | Offline, timeout, slow write and retry scenarios |
| Consistency and recognition | Sidebar and breadcrumbs, domain wording, URL paging/filter state | Unify state conventions across demo/live features |
| Progressive disclosure | Company relationship links, import preview before confirmation, conversion optional deal | Review focus and state when customer linkage fails |
| User control | Native dialogs and accessible controls, Ctrl/Cmd+K and Escape | Keyboard-only full journey, focus return and mobile actions |
| Error prevention | Explicit bulk selections, required form fields, stage and reopen guards | Label error association and validation recovery across screen readers |
| Responsive structure | Four tested viewport sizes with both themes and document overflow check | Zoom at 200%, touch targets, horizontal scroll within grids |
| Contrast and motion | Semantic theme, selected desktop axe checks and reduced-motion test context | Manual contrast in focus/disabled states and dynamic notifications |

Axe evidence reports zero issues in 14 selected 1440 px desktop scans. Scope is seven authenticated routes in two themes. This is partial accessibility evidence. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [Nielsen Norman Group heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/)

## Selected screenshot evidence

| ID | Evidence | Caption |
|---|---|---|
| S01 | [Baseline desktop](screenshots/01-baseline-dashboard.png) | Original fictional demo snapshot, 1440 px light |
| S02 | [Live dashboard](screenshots/02-v2-dashboard.png) | Period selector, booking and current open pipeline, 1440 px light |
| S03 | [Sign-in](screenshots/03-v2-login.png) | Signed-out guarded workspace, 1280 px light |
| S04 | [Lead directory](screenshots/04-v2-leads.png) | Search, filters, selection and workspace actions, 1440 px light |
| S05 | [Qualified lead](screenshots/05-v2-lead-detail.png) | Edit entry point and optional-opportunity conversion. Direct contact fields redacted. |
| S06 | [Live deals](screenshots/06-v2-deals.png) | Scoped list of opportunities, 1440 px light |
| S07 | [My Day](screenshots/07-v2-work.png) | Personal and overdue work in Dhaka context, 1440 px light |
| S08 | [Sales report](screenshots/08-v2-report.png) | Period metrics and source breakdown, 1280 px light |
| S09 | [Import entry](screenshots/09-v2-import.png) | Upload and preview entry screen, 1280 px light |
| S10 | [Mobile leads](screenshots/10-v2-mobile-leads.png) | Dark controls, search and More navigation, 390 px |
| S11 | [Mobile work](screenshots/11-v2-mobile-work.png) | Agenda and follow-up actions, 390 px light |
| S12 | [Tablet dashboard](screenshots/12-v2-tablet-dashboard.png) | Dark metrics view and sidebar, 768 px |

Captures represent seeded fictional content. The Chrome runner logs verify customer edits, close and reopen, task updates, meeting outcomes and mapped import results. The retained screenshots do not depict the saved forms, modal or intermediate action states for those flows. [Browser evidence](16_EVIDENCE_INDEX.md)
