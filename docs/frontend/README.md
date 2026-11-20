# OpsPilot AI frontend plan

This folder contains the proposed frontend scope and implementation plan for OpsPilot AI. It is based on the supplied system-design image and the current Angular 22.3 scaffold. These documents describe planned work; they do not define backend implementation or claim that any feature is already built.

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

The repository has an Angular 22.3 app with a local mock role-login flow, a responsive role-aware navigation shell, protected route placeholders, and shared page-state UI. The incident, application, and integration product features remain planned; local role preview is not production authentication.

## What to implement next

Follow [Phase 2 in the roadmap](./roadmap.md#phase-2--overview-and-application-registry): extend the mock API with application/environment list and detail fixtures, then build the overview summary and application registry against those contracts. Product/backend sign-off on the Phase 0 proposals remains required before production API integration.

## Planning assumptions

- The backend owns collection and normalization of telemetry, incident detection and correlation, AI investigation, policy evaluation, audit persistence, and execution of approved actions.
- The frontend uses the platform's application API. External AI clients use the backend MCP interface; the browser does not connect to MCP directly.
- Local Docker Compose and cloud deployments should use the same frontend behavior with environment-specific API configuration.
- The detailed API shapes, identity provider, live-update transport, and role model remain decisions to confirm with the backend/product owners.
