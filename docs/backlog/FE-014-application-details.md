# FE-014 — Application details from persisted create/update data

**Priority:** P1 · **Status:** Proposed · **Area:** Registry

## Description

Make the application details page a faithful view of the current application record returned by the Registry. Show the application-level fields collected during registration and subsequent edits, together with the latest saved anomaly-detection and data-source configuration where the read contract provides it. Do not derive details from stale list rows, hard-coded mock labels, or fields the backend does not return.

## User outcome

As an operator, I can inspect the saved application configuration and trust that the details reflect the most recent successful registration or update.

## Scope and acceptance criteria

- [ ] Details are loaded from the agreed application detail/read endpoint using the selected application's server-owned identifier.
- [ ] The page displays the persisted application fields from the registration/update contract, including name, description, owner team, Git URL, criticality, enabled state, and application-level threshold values when returned.
- [ ] The page displays the latest saved anomaly-detection and data-source configuration only when returned by the corresponding read contract; unsaved form state is never represented as persisted data.
- [ ] After a successful edit/update, details refresh from the server and show the saved values.
- [ ] Missing optional values have a clear “not set” presentation; loading, not-found, service-error, and permission-denied states are handled.
- [ ] No environment, pause, or registration dry-run state is fabricated or displayed unless it remains part of the confirmed application details contract.
- [ ] Mock fixtures and API-backed behavior use the same detail response shape.

## Dependencies and decisions

Application detail response schema and read-after-update behavior; endpoint/authorization contract; and whether anomaly/source configuration is embedded in the application response or requires separate update/read calls. The backend must identify which fields are persisted at application level.

## Contribution guide

1. Confirm the detail endpoint and response contract with backend; identify fields that are authoritative versus separately loaded.
2. Update data-access types/client and mock detail fixtures before binding the template.
3. Ensure detail rendering uses only server responses and refreshes after successful updates.
4. Cover initial load, refresh after update, missing optional fields, not found, permission denial, partial source data, and retryable failures.
5. Review heading hierarchy, accessible labels, keyboard behavior, responsive layout, and light/dark mode; run tests/build.
6. Follow the shared [CONTRIBUTING guide](../../CONTRIBUTING.md).
