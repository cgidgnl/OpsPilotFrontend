# FE-008 — Evidence source health, privacy, and retention

**Priority:** P0 · **Status:** Proposed · **Area:** Evidence Collection and security

## Description

Present collected evidence with its source, time window, freshness, access level, and collection outcome, while respecting backend masking and retention. The proposal collects from Splunk, GitHub, and Azure DevOps after anomaly confirmation, continues when a source fails, masks PII before storage/AI, uses read-only credentials, and suggests 30-day evidence retention. The frontend currently shows summaries/links and source failures from mock data; it must not access source systems directly.

## User outcome

As an authorized responder, I can assess evidence quality and source coverage without exposing data I should not see or mistaking incomplete data for success.

## Scope and acceptance criteria

- [ ] Evidence responses identify source, collection time/window, link, and redaction/access level where applicable.
- [ ] Partial source failures are visible beside successful evidence and do not block displaying available evidence.
- [ ] Restricted viewers receive only the backend-authorized summary; sensitive links/data require explicit capability.
- [ ] The UI does not store raw evidence or credentials in browser persistence or logs.
- [ ] Expired/retained evidence has a clear unavailable state if backend provides retention metadata.
- [ ] Backend and security owners approve PII masking, source access, and retention policy before production evidence is enabled.

## Dependencies and decisions

Evidence API/pagination, masking boundary, role-based fields, retention duration (30 days is a proposal, not approved policy), source-link access, and read-only connector operation.

## Contribution guide

1. Review the security-approved data classification and API response before building evidence UI.
2. Update evidence contracts, fixtures, and rendering together; avoid arbitrary HTML/raw log rendering.
3. Add tests for redacted/full responses, failed sources, empty evidence, stale/expired evidence, and permission changes.
4. Review links, clipboard behavior, telemetry/logging, and storage for accidental sensitive-data exposure.
5. Run tests/build and document evidence access assumptions in the PR.
6. Follow the shared [CONTRIBUTING guide](../../CONTRIBUTING.md).
