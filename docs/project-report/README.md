# SalesDesk CRM V2 project report package

**Version 1.0 · 1 December 2026**  
**Inspected application** `feature/salesdesk-crm-v2` at `d6c714aaefa7158b2b3aa17d74d62aed4df82465`  
**Disposition** Engineering milestone ready for owner review. Staging and production approval remain open.

## Supervisor reports

| Report | Formal PDF | Editable Word | Standalone HTML | Maintainable source |
|---|---|---|---|---|
| Executive | [PDF](export/SalesDesk_CRM_V2_Executive_Report.pdf) | [DOCX](export/SalesDesk_CRM_V2_Executive_Report.docx) | [HTML](export/SalesDesk_CRM_V2_Executive_Report.html) | [Markdown](01_EXECUTIVE_PROJECT_REPORT.md) |
| Technical | [PDF](export/SalesDesk_CRM_V2_Technical_Report.pdf) | [DOCX](export/SalesDesk_CRM_V2_Technical_Report.docx) | [HTML](export/SalesDesk_CRM_V2_Technical_Report.html) | [Markdown](02_TECHNICAL_ENGINEERING_REPORT.md) |

The reports retain approval placeholders. Use Word for comments and management review. Update Markdown for persistent changes and regenerate both exports. HTML embeds report figures and is readable offline.

## Engineering references

| Topic | Document |
|---|---|
| Requirements, roles and acceptance | [03 Requirements and traceability](03_REQUIREMENTS_AND_TRACEABILITY.md) |
| Business rules and CRM lifecycle | [04 CRM domain and business processes](04_CRM_DOMAIN_AND_BUSINESS_PROCESSES.md) |
| Components and architecture decisions | [05 Architecture and design](05_ARCHITECTURE_AND_DESIGN.md) |
| SQL model, fields and constraints | [06 Database and data dictionary](06_DATABASE_AND_DATA_DICTIONARY.md) |
| HTTP contracts, endpoints and drift | [07 API and integration reference](07_API_AND_INTEGRATION_REFERENCE.md) |
| UX, accessibility and screenshot captions | [08 UI UX and accessibility](08_UI_UX_AND_ACCESSIBILITY.md) |
| Roles, policy and data safeguards | [09 Security and permission matrix](09_SECURITY_AND_PERMISSION_MATRIX.md) |
| Test method and status | [10 Testing and quality assurance](10_TESTING_AND_QUALITY_ASSURANCE.md) |
| Recomputed benchmark and bundle sizing | [11 Performance benchmarks](11_PERFORMANCE_BENCHMARKS.md) |
| Startup, deployment and recovery | [12 Deployment and operations](12_DEPLOYMENT_AND_OPERATIONS.md) |
| Review baseline and V2 commits | [13 Change management](13_CHANGE_MANAGEMENT_REPORT.md) |
| Open work, owners and release criteria | [14 Risk register and roadmap](14_RISK_REGISTER_AND_ROADMAP.md) |
| Maintainer orientation | [15 Technical handover](15_TECHNICAL_HANDOVER.md) |
| Source and artifact provenance | [16 Evidence index](16_EVIDENCE_INDEX.md) |
| Approval record | [17 Supervisor acceptance checklist](17_SUPERVISOR_ACCEPTANCE_CHECKLIST.md) |
| Agent onboarding | [18 AI continuation context](18_AI_CONTINUATION_CONTEXT.md) |

[Diagram catalog](diagrams/README.md) · [Quality gates](evidence/quality-gates.md) · [Git before](evidence/git-before.txt) · [Git after](evidence/git-after.txt)

## Regeneration

Requirements are Node.js 22 or later, npm, a local Chromium or Chrome executable, and LibreOffice Writer on PATH for PDF export. The original report build used managed Node 24.22.3, Chrome 156, local Mermaid rendering, and LibreOffice. Run from the repository root. The command installs the pinned documentation tools into a private temporary directory, independently of the application manifests and locks.

```bash
report_tools=$(mktemp -d)
npm install --prefix "$report_tools" --no-audit --no-fund \
  mermaid@11.12.2 playwright@1.62.1 docx@9.6.1 marked@17.0.5 sharp@0.35.5

REPORT_NODE_MODULES="$report_tools/node_modules" \
REPORT_MERMAID="$report_tools/node_modules/mermaid/dist/mermaid.min.js" \
REPORT_CHROME=/usr/bin/google-chrome \
node docs/project-report/generate-reports.mjs --pdf
```

Set `REPORT_CHROME` to the absolute browser path on your machine. The generator uses local files for diagram input and blocks HTTP requests from the rendering page. Omit `--pdf` to render diagrams, DOCX and HTML without LibreOffice. Verify page totals, contents page numbers, legibility and image/caption alignment after edits. [Generator](generate-reports.mjs)
