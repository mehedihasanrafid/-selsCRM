# Sanitized test evidence

Read from preserved fixture logs. Operational paths, host names, identifiers, tokens and connection details are omitted. Lines are reproduced or trimmed to safe test markers. No new application tests were run for the documentation.

## Frontend unit assertions

Artifact `.review/locked-web-unit-assertions.log`.

- tests 38
- pass 38
- fail 0

## Backend integration

Artifact `.review/reopen-integration.log`.

- Test Files  1 passed
- Tests  23 passed

## Live browser

Artifact `.review/reopen-browser.log`.

- PASS invalid/valid login, restored session, page 6, lead create/edit/reload, conversion, deal close/reopen/reload
- PASS keyboard command search and Escape
- PASS mapped import with one valid and one failed row
- PASS customer creation, edit, reload and company relationship
- PASS task creation, completion and reopen, meeting creation and persisted outcome
- PASS mobile More navigation
- PASS logout and protected direct link, responsive overflow checks
- PASS screenshots and no uncaught page errors

## Recovery

Artifact `.review/restore.log`.

- PASS restored database checksums and attachment directory comparison

## API build

Artifact `.review/locked-web-build.log`.

- ✓ built in 5.80s

## Demo build

Artifact `.review/demo-build.log`.

- ✓ built in 6.47s

## Production-mode smoke

The retained `.review/production-smoke.log` contains production environment startup, a ready response with the database connected, and a graceful shutdown marker. Worker liveness and OpenAPI are checks in the helper. The log is retained locally. This excerpt omits request IDs, process IDs, host and local fixture paths.
