# OpsPilot AI frontend plan

This folder contains the frontend scope and implementation plan for the OpsPilot AI proof of concept. It is based on the supplied system design and the Angular 22.3 app. Mock-backed screens are identified in the roadmap; the local POC does not define production backend behavior.

## Documents

- [Frontend scope and product areas](./scope.md) — users, responsibilities, navigation, and frontend boundaries.
- [Frontend architecture](./architecture.md) — Angular structure, shared patterns, and deployment considerations.
- [Implementation roadmap](./roadmap.md) — phased work, dependencies, and completion gates.
- [Phase 0 requirements](./phase-0-requirements.md) — discovery, contract, UX, and readiness requirements before feature development.
- [Recommended roles and state model](./domain-model.md) — role capabilities, incident/investigation/recommendation/action states, and mock-login assumptions.
- [User flows](./user-flows.md) — Mermaid diagrams for incident investigation and configuration.
- [API and UI state contracts](./api-and-state.md) — frontend-facing data needs and loading/error behavior to agree with the backend.
- [P0 mock API contract](./mock-api/README.md) — provisional OpenAPI contract and JSON fixtures for starting frontend work with mocked data.

## Current starting point

The repository has an Angular 22.3 app with a local mock role-login flow, a responsive role-aware navigation shell, mock-backed overview and application registry, protected route placeholders, and shared page-state UI. Incident queue/detail and integration/configuration features remain planned; local role preview is not production authentication.

## What to implement next

Follow [Phase 3 in the roadmap](./roadmap.md#phase-3--incident-queue-and-lifecycle): build the mock-backed incident queue with filters, pagination, URL state, and an event timeline. Phase 0 decisions are POC working assumptions; product/backend/security approval is required only before production API, identity, evidence, or action integration.

## Planning assumptions

- The backend owns collection and normalization of telemetry, incident detection and correlation, AI investigation, policy evaluation, audit persistence, and execution of approved actions.
- The frontend uses the platform's application API. External AI clients use the backend MCP interface; the browser does not connect to MCP directly.
- Local Docker Compose and cloud deployments should use the same frontend behavior with environment-specific API configuration.
- The detailed API shapes, identity provider, live-update transport, and role model remain decisions to confirm with the backend/product owners.
