# Security and permission matrix

The review applies authentication, session, authorization, validation, file and operational categories from OWASP ASVS 5.0.0. It records inspection and selected regressions. [OWASP ASVS](https://asvs.owasp.org/)

| Capability | Executive | Manager | Administrator | Additional rule |
|---|---|---|---|---|
| Lead/deal list and detail | Own | Assigned/managed team owners | Organization | Current owner and non-deleted record |
| Lead/deal create or ordinary update | Own | Scoped owner | Active organization owner | Domain validation and versions where required |
| Reassign leads/deals | Denied | Active scoped owner | Active organization owner | Recheck current record scope and version |
| Close deal | In scope | In scope | In scope | Terminal stage flags, value or loss reason |
| Reopen or move closed deal | Denied | Denied | Allowed with guards | Open stage requires reason |
| Contact/company | Owned | Scoped | Organization | Related-company access independently checked on linked creation |
| Task/meeting | Own assignee/owner | Team scope | Organization | Current linked parent scope also applies |
| Search and report | Scoped | Scoped | Scoped organization | Query-level filters |
| Notifications | Recipient | Recipient | Recipient | Linked parent or authorized work visibility |
| Imports and exports | Per initiator and record scope | Per initiator and scope | Admin exceptions per endpoint | Recheck access at processing or download where implemented |
| Files | Current parent scope | Current parent scope | Current parent scope | Allowlisted types and size, private storage and download recheck |
| Monthly targets | Read where exposed | Write for scoped users | Organization | Appropriate user and period |
| Account/role/team admin | Self profile only | Limited team target operations | Administrative mutators | Session revocation on relevant lifecycle change |
| Audit, trash and pipeline writes | Denied where admin-gated | Denied where admin-gated | Allowed with endpoint rules | Restore dependency checks, permanent purge restrictions |
| Host backup/restore | Outside app role | Outside app role | Outside app role | Separate DBA/platform authorization |

[Scope helpers](../../backend/src/policies/scopePolicy.ts#L38-L185) · [Auth middleware](../../backend/src/middleware/authMiddleware.ts#L36-L107) · [Permission reference](../../backend/docs/permissions.md)

## Controls and risk evidence

- Session · opaque random values, hashed token lookup, expiry/revocation, bcrypt-backed credentials, transactional password/session replacement. CSRF required for state-changing cookie requests. Logout revokes session. Production cookie Secure and SameSite=Lax. Login limiter is local to one process.
- Authorization · role gates and current row filtering. Parent checks on work, dynamic export scope and authorized downloads. Concurrency between authorization and mutations, stale direct links and restores need additional coverage.
- Data handling · fixed route/SQL identifier maps and bindings, field validation, CSV neutralization, React text rendering, attachment type/size checks, no-store and nosniff. React Router audit findings remain open.
- Logging and audit · request IDs and sanitized central error logging. Identifiers and audit history need retention and access controls. Host credentials, raw SQL exports and browser logs should remain private.
- Secret management · active tree untracking is verified. Owner evaluates prior issuance and revokes or rotates affected credentials in an approved environment. No historical contents were included here.
- Recovery · fixture smoke and selected synthetic checksums. Verify approved operator credentials, media isolation, encryption, retention and audit before production.

[Risk register](14_RISK_REGISTER_AND_ROADMAP.md) · [Authorization flow](diagrams/09-authorization.svg)

The browser sets the default `x-csrf-token` header. Any deployment overriding the backend header name must reconcile browser behavior before rollout. The scope model is single-company. Review team movement separately from record transfer and account deactivation.
