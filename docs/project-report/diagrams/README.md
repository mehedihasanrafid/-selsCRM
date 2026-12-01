# Engineering diagram catalog

All diagrams describe the inspected V2 revision except elements explicitly labelled proposed. Each SVG is generated directly from the corresponding Mermaid file. Architecture views are C4-style context and container diagrams. The use-case view uses UML actor and use-case semantics rendered with Mermaid flowchart nodes. Diagram facts are paired with implementation references in the [evidence index](../16_EVIDENCE_INDEX.md).

| Fig. | View | Source | Render | Legend and interpretation |
|---|---|---|---|---|
| D01 | C4 system context | [MMD](01-context.mmd) | [SVG](01-context.svg) | People, CRM boundary and integrations. Arrows show user or system interactions. |
| D02 | C4 containers | [MMD](02-container.mmd) | [SVG](02-container.svg) | Rectangles are applications/processes, cylinders are stores. |
| D03 | Components | [MMD](03-components.mmd) | [SVG](03-components.svg) | Arrows represent dependencies or data access. |
| D04 | Core ERD | [MMD](04-erd.mmd) | [SVG](04-erd.svg) | Circle optional, bars one, crow's foot many. The full dictionary covers supporting tables. |
| D05 | UML-style use cases | [MMD](05-use-cases.mmd) | [SVG](05-use-cases.svg) | Actor-labelled rectangles and rounded use cases. Role associations emphasize distinctive journeys. |
| D06 | Lead to deal | [MMD](06-lead-business.mmd) | [SVG](06-lead-business.svg) | BPMN-style start/end, activities and exclusive decisions. Contact/account shown on default path. |
| D07 | Deal lifecycle | [MMD](07-deal-state.mmd) | [SVG](07-deal-state.svg) | Labelled state transitions. Open and terminal states derive from configured flags. |
| D08 | Authentication | [MMD](08-authentication.mmd) | [SVG](08-authentication.svg) | Browser path. Messages follow time down the page. |
| D09 | Authorization | [MMD](09-authorization.mmd) | [SVG](09-authorization.svg) | Decisions show guard failures. Endpoint-specific access can further restrict actions. |
| D10 | Lead conversion | [MMD](10-conversion.mmd) | [SVG](10-conversion.svg) | Existing links on retry and SQL transaction for an eligible conversion. |
| D11 | Deal close and reopen | [MMD](11-close-reopen.mmd) | [SVG](11-close-reopen.svg) | Alternating paths with commit on valid transitions only. |
| D12 | Import and worker | [MMD](12-import-worker.mmd) | [SVG](12-import-worker.svg) | Preview, SQL job, lease, row processing and results. |
| D13 | Deployment | [MMD](13-deployment.mmd) | [SVG](13-deployment.svg) | Compose/configuration view. Proposed edge explicitly dashed. |
| D14 | Backup and restore | [MMD](14-recovery.mmd) | [SVG](14-recovery.svg) | Solid fixture workflow and dashed proposed environment rehearsals. |
