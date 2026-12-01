# Security and release checklist

| Gate | Status | Owner review |
|---|---|---|
| Current-tree artifact hygiene | PASS | Check paths only. Ignored working files may still exist locally. |
| Historical exposure | BLOCKED | In a restricted environment, confirm and revoke or rotate any issued database, SMTP, webhook, cache or other service credentials. Review prior uploads and failed CSV for private information. Coordinate history cleanup separately. |
| Auth and CSRF | PASS | Verify cookie behavior behind the target TLS and reverse proxy. |
| Cross-role integrity | NOT TESTED | Reassignment, scoped access and conversion checks pass. Finish direct file/job, concurrent reopen, linked restore and background scope cases. |
| Runtime | PASS / NOT TESTED | Built API and worker passed local smoke. Docker and hosted CI remain open. |
| Recovery | PASS / NOT TESTED | Synthetic DB and attachment restore passed. Rehearse the real operator process before deployment. |
| Dependencies | FAIL | Two moderate frontend Router advisories remain in the dated audit. Review reachability and test a compatible patch. |
| Worker crash and mail | NOT TESTED | Capture-only mail and normal replay tested. Verify lease handover and recovery across external delivery and durable confirmation before enabling SMTP. |

Production expects explicit database configuration, a non-root DB account, and an HTTPS app origin. Review TLS, storage permissions, readiness, backups and logs against the target environment. Untracking affects the current tree. Historical remediation and deployment remain owner-controlled.

The dated audit lists an SSR hydration advisory and a backslash redirect advisory. The live app uses client-rendered navigation with fixed route prefixes. The SSR path does not run in that build. A complete navigation audit and the compatibility work for the major Router upgrade remain open. [SSR advisory](https://github.com/advisories/GHSA-337j-9hxr-rhxg) · [Redirect advisory](https://github.com/advisories/GHSA-wrjc-x8rr-h8h6)
