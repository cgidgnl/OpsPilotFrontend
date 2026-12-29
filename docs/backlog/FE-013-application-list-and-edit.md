# FE-013 — Applications table and update-only configuration

**Priority:** P1 · **Status:** Proposed · **Area:** Registry

## Description

Present registered applications as a clear tabular list and align editing with the new application request. Remove environment columns/actions and the pause/resume button and their associated frontend state, API calls, and mock behavior. The Edit form contains the application fields used at registration. Separate anomaly-detection and data-source forms are available only when updating an existing application; they are not part of registration.

The supplied registration contract includes top-level `errorThreshold` and `windowSeconds`, while this request also says anomaly-detection forms should be update-only. Backend/product must define how those fields relate so the frontend does not show duplicate controls or silently discard data.

## User outcome

As an operator, I can scan application records in a table, edit their application-level fields, and update anomaly/data-source configuration only for an existing application.

## Scope and acceptance criteria

- [ ] Applications are shown in a semantic, responsive table using fields actually returned by the application list API, including name, owner team, criticality, enabled state, and other agreed request fields.
- [ ] Environment columns/counts and environment actions are removed from the list.
- [ ] Pause/resume controls, state transitions, and related API/mock logic are removed. `enabled` remains an application request/edit field only if confirmed by the backend contract; it must not be presented as a pause action.
- [ ] Edit opens a form prefilled from the selected application's current values and uses the same application-level fields and validation as registration.
- [ ] Anomaly-detection and data-source forms are accessible only for update of an existing application and submit through their agreed update contracts.
- [ ] The mapping between top-level registration `errorThreshold`/`windowSeconds` and the update-only anomaly form is explicit and produces one consistent persisted value.
- [ ] Successful updates refresh the row from the server; failures retain entered values and identify the affected field or operation.
- [ ] Loading, empty, unavailable, and permission-denied states are clear and accessible.

## Dependencies and decisions

Application list/update OpenAPI schemas; whether `enabled` is editable and what it means without pause/resume; API ownership and routes for anomaly/data-source updates; mapping of `errorThreshold`/`windowSeconds`; and exact table fields. Deletion behavior is unchanged by this item unless the product/API owner separately approves a change.

## Contribution guide

1. Confirm list and update endpoints, field ownership, `enabled` semantics, and anomaly/source update payloads with backend/product.
2. Remove environment and pause/resume actions from templates, state, services, mock routes, and fixtures; verify no hidden callers remain.
3. Reuse typed form controls/validation for registration and core edit fields; keep existing-application update forms separated from registration.
4. Test list loading/empty/error states, prefilled edits, successful refresh, API validation failures, and update-only anomaly/source configuration.
5. Manually verify table semantics, keyboard access, focus management for edit drawers/dialogs, narrow screens, and light/dark mode; run tests/build.
6. Follow the shared [CONTRIBUTING guide](../../CONTRIBUTING.md).
