# Risk register and roadmap

Likelihood is an engineering estimate for the contemplated release, not observed incidence. Impact reflects the business consequence if the condition occurs. Owners below are proposed roles.

| ID | Priority | Description and evidence | Severity / likelihood | Impact | Mitigation and proposed owner | Acceptance criterion |
|---|---|---|---|---|---|---|
| P0-01 | P0 | Historical credential and file issuance unresolved · E01/E14 | Critical / unknown | Unauthorized access or privacy exposure | System owner and security lead review authorized history and provider issuance. Revoke/rotate and assess artifacts. | Signed closure for each affected secret class and private artifact exposure. |
| P0-02 | P0 | Coverage gaps for stale linked files, restore and concurrent scope decisions · E03/E13 | High / possible | Wrong team retains access or recreates links | Backend lead and QA expand isolated HTTP checks. Review transactional rechecks. | All entity/role and stale-link cases deny access or produce consistent approved results. |
| P0-03 | P0 | Worker interruption after provider effect before durable completion · E06/E13 | High / possible | Duplicate delivery or missed follow-up | Platform/backend leads rehearse crash and recovery, design reconciliation or provider idempotency | Controlled failure and replay test demonstrates resolved or observable side effects. |
| P0-04 | P0 | Container, hosted CI, chosen TLS/proxy and production-like backup unverified · E15 | High / possible | Failed rollout, auth breakage or unrecoverable data | Platform lead verifies actual staging topology and rollback | Repeatable staged deploy, protected real-mode auth, image/worker smoke, restore and rollback sign-off. |
| P1-01 | P1 | Global search p95 955.4 ms against 500 ms target · E07 | Medium / likely in representative lab | Slow query interaction and database pressure | Backend lead profile predicates, scope and indexes before changes | Same documented workload meets budget and permission regression. |
| P1-02 | P1 | Two moderate Router findings and contract drift · E10/E13 | Medium / possible | Navigation exposure or API-client mismatch | Technical lead reviews reachability, upgrades compatible release and reconciles YAML | Dated lock audit and tests. Spec/client contract covers supported operations and errors. |
| P1-03 | P1 | Live governance, handoff, cohort and historical forecast incomplete · E11/E12 | Medium / likely | Manual work and inconsistent analytics | Product and engineering agree on workflows/definitions and implement slices | Traceable E2E per flow. Defined cohorts and time/window ownership. |
| P1-04 | P1 | Automated accessibility limited to selected DOM states · E05 | Medium / possible | Keyboard or assistive users cannot complete workflows | Frontend and QA run guided 200% zoom, keyboard, screen reader and dynamic error checks | Reviewed journey matrix with recorded evidence and resolved blockers. |
| P2-01 | P2 | Commercial localization and configurable branding pending · E11 | Low / scoped | Higher effort for separate teams and reporting locales | Product owner validates demand and scope | Approved configuration model, demo and migration implications. |
| P2-02 | P2 | Design review gallery and optional templates pending · E11 | Low / scoped | Higher UX review and onboarding effort | Product/frontend owners agree on maintenance value | Dedicated test/demo surface with no production fixture leakage. |

**Gates.** Owner review evaluates the delivered milestone. Staging permission requires P0 prerequisites for the designated fixture, named owners and a run plan. Production release requires closed P0 results, reviewed P1 decisions, operational ownership and recorded approval.

[Acceptance checklist](17_SUPERVISOR_ACCEPTANCE_CHECKLIST.md) · [Security assessment](09_SECURITY_AND_PERMISSION_MATRIX.md)
