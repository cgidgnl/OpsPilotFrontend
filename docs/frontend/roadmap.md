# Frontend implementation roadmap

This roadmap sequences frontend work around the incident investigation workflow. A phase is complete when its gate is met and its user-visible states have been reviewed. Backend/API dependencies are called out because the frontend cannot invent authoritative incident or action behavior.

## Current delivery status

- **Phase 0:** Frontend requirements, mock API contract, and recommended roles/states are documented. Product/backend/security sign-off is still pending; the proposal is not the production contract.
- **Phase 1:** Implemented as a local mock-first shell with role-aware navigation, route placeholders, and reusable page states. Angular build passes. Manual visual/accessibility review remains part of the cross-phase completion checks.
- **Next implementation:** Phase 2. Start by extending the mock API contract and fixtures for overview health, applications, and environments, then build those frontend views.

## Phase 0 — Product and API alignment

**Plan:** Complete the requirements and decisions in [Phase 0 requirements](./phase-0-requirements.md). Confirm user roles, incident lifecycle, severity taxonomy, required evidence, recommendation and approval states, API operations, error conventions, pagination/filter semantics, and live-update transport. Create representative API examples and agree on local/cloud API configuration.

**Frontend outputs:** Approved page-level requirements, route map, interaction notes, permission matrix, typed contract proposal, [P0 mock API contract and fixtures](./mock-api/README.md), UI state inventory, and a list of unresolved decisions with owners.

**Gate:** Product and backend owners sign off on the required user flows and API/permission contracts. The frontend can represent normal, empty, partial, stale, forbidden, pending, and failed responses without guessing domain behavior. No unresolved decision blocks Phase 1 shell work.

## Phase 1 — App shell and design foundation

**Plan:** Replace the generated welcome view with the navigation shell, responsive content layout, shared typography/color/status tokens, accessible focus behavior, and reusable loading/empty/error patterns. Add lazy route placeholders for the main areas.

**Frontend outputs:** Shell, navigation, route skeleton, and initial shared components.

**Status:** Implemented in the Angular app. The shell includes a skip link, role-filtered navigation, mock environment indicator, sign-out, responsive layout, protected placeholders for the main routes, and a shared page-state component. The mock capability guard is for local preview only; backend authorization remains authoritative.

**Gate:** Every main area is navigable, the shell works at narrow widths, and common page states have a consistent treatment.

## Phase 2 — Overview and application registry

**Plan:** Build platform health and incident summary cards, recent deployment context, application list/detail views, and navigation from an application to related incidents. Show data freshness and integration coverage.

**Dependencies:** Summary, application, environment, and related-incident read APIs. The current mock contract only covers the overview incident/source summary and P0 incident flows; add application and environment endpoints/fixtures before wiring these pages.

**Recommended first task:** Extend [the mock API contract](./mock-api/README.md) with application list/detail and environment examples, then implement overview and registry views against those fixtures.

**Gate:** A user can identify an unhealthy application, understand the freshness/coverage of its data, and navigate to an associated incident.

## Phase 3 — Incident queue and lifecycle

**Plan:** Build a filterable/sortable incident inbox, severity and lifecycle presentation, pagination or incremental loading, and an incident event timeline. Keep filters in the URL where useful for sharing and refresh.

**Dependencies:** Incident list/detail read APIs, agreed status transitions, filtering and pagination semantics, and event timestamps.

**Gate:** A user can find an incident, understand its current state and history, and open its investigation detail.

## Phase 4 — Evidence, investigation, and approvals

**Plan:** Present investigation summary and confidence alongside source-attributed evidence. Group logs, metrics, traces, deployment events, and application context. Display recommendations with rationale, risk, policy checks, and approval requirements. Add explicit approve/reject confirmation and pending/result states.

**Dependencies:** Investigation/evidence read APIs, recommendation schema, authorization model, and approval/action APIs. The backend must enforce policy and execute any approved action.

**Gate:** An authorized engineer can review evidence and submit a decision; the interface distinguishes recommendation from execution and renders the authoritative outcome.

## Phase 5 — Integrations and configuration

**Plan:** Show source connection/ingestion health and configure supported application, environment, threshold, and integration settings. Use clear validation, permission, and save-result states. Do not expose secrets back to the browser after submission.

**Dependencies:** Integration and configuration schemas, credential-handling rules, validation responses, and access control.

**Gate:** An operator can identify a missing or unhealthy source and make authorized configuration changes with a clear result.

## Phase 6 — Notifications, chat, audit, and feedback

**Plan:** Add in-app notification entry points, links from external notifications, incident-context chat, visible audit history, and feedback capture for investigation results. Preserve evidence references in chat answers where the API supports them.

**Dependencies:** Notification delivery/link contract, chat endpoint and context rules, audit read API, and feedback API.

**Gate:** Users can return from a notification or chat answer to traceable incident context, and feedback is associated with the correct investigation.

## Cross-phase completion checks

- Review keyboard operation, focus handling, contrast, accessible names, and screen-reader announcements.
- Review responsive behavior and long/large evidence content.
- Review loading, no-results, partial-data, stale, network failure, unauthorized, and action-failure states.
- Confirm permissions are reflected in the UI while still enforced by the backend.
- Keep the application buildable at each phase; add automated checks as part of implementation planning and CI setup.
