# Frontend implementation roadmap

This roadmap sequences frontend work around the incident investigation workflow. A phase is complete when its gate is met and its user-visible states have been reviewed. Backend/API dependencies are called out because the frontend cannot invent authoritative incident or action behavior.

## Current delivery status

- **Phase 0:** POC requirements, mock API contract, and recommended roles/states are documented. These are accepted working assumptions for mock-backed development; production sign-off is only required before live API/auth/action integration.
- **Phase 1:** Implemented as a local mock-first shell with role-aware navigation, route placeholders, reusable page states, a larger type scale (16px base, 14px supporting, 12px metadata), Tailwind CSS v4, and light/dark themes. The theme follows the operating system until the user selects a mode, then persists that choice. Angular build passes. Manual visual/accessibility review remains part of the cross-phase completion checks.
- **Phase 2:** Implemented for the mock POC. The mock API serves summary, application list/detail, environment, and incident data. The overview shows health metrics, source freshness, recent deployments, and incidents; the application registry supports search/health/environment filters and detail navigation. Angular build passes.
- **Next implementation:** Phase 3. Build the incident queue and lifecycle view against the existing mock incident endpoints, including status/severity filters, pagination, URL-persisted filters, and an incident event timeline. Keep the local mock API as the data source.

## Phase 0 — Product and API alignment

**Plan:** Define the recommended roles, incident lifecycle, severity taxonomy, evidence presentation, recommendation/approval states, mock API operations, error conventions, pagination/filter semantics, and representative payloads. Treat them as working assumptions for the POC; confirm production contracts in the production integration gate.

**Frontend outputs:** POC page-level requirements, proposed route map and permission matrix, typed mock contract, [mock API fixtures](./mock-api/README.md), UI state inventory, and a production follow-up decision log.

**POC gate:** Build and review normal, empty, partial, stale, forbidden, pending, and failed states from the documented fixtures. Product/backend/security sign-off is not required for the mock POC.

**Production gate:** Confirm live identity, permissions, API schemas, evidence handling, and action semantics with product/backend/security owners before replacing mock services.

## Phase 1 — App shell and design foundation

**Plan:** Replace the generated welcome view with the navigation shell, responsive content layout, shared typography/color/status tokens, accessible focus behavior, and reusable loading/empty/error patterns. Add lazy route placeholders for the main areas.

**Frontend outputs:** Shell, navigation, route skeleton, and initial shared components.

**Status:** Implemented in the Angular app. The shell includes a skip link, role-filtered navigation, mock environment indicator, sign-out, responsive layout, protected placeholders for the main routes, and a shared page-state component. The mock capability guard is for local preview only; backend authorization remains authoritative.

**Gate:** Every main area is navigable, the shell works at narrow widths, and common page states have a consistent treatment.

## Phase 2 — Overview and application registry

**Plan:** Build platform health and incident summary cards, recent deployment context, application list/detail views, and navigation from an application to related incidents. Show data freshness and integration coverage.

**Dependencies:** The POC uses local mock summary, application, environment, and related-incident endpoints. Production API confirmation is deferred to the production integration gate.

**Gate:** A user can identify an unhealthy application, understand the freshness/coverage of its data, and navigate to an associated incident.

**Status:** Implemented for the local POC. The overview and application registry use typed Angular HTTP resources backed by the local mock API. Application and environment data remain sample fixtures, not live telemetry.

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
