# OpsPilot AI frontend plan

This folder documents the OpsPilot AI Angular MVP v-1 and its alignment with the Dec 1, 2026 Service Design Proposal draft. The proposal describes a Spring Modulith backend; this repository implements the browser client and a local mock only. Backend proposal status must not be read as a claim that those services are implemented here.

## Documents

- [Frontend scope and product areas](./scope.md) — users, responsibilities, navigation, and frontend boundaries.
- [Frontend architecture](./architecture.md) — Angular structure, shared patterns, and deployment considerations.
- [Implementation roadmap](./roadmap.md) — phased work, dependencies, and completion gates.
- [Phase 0 requirements](./phase-0-requirements.md) — discovery, contract, UX, and readiness requirements before feature development.
- [Recommended roles and state model](./domain-model.md) — role capabilities, incident/investigation/recommendation/action states, and mock-login assumptions.
- [User flows](./user-flows.md) — SVG diagrams for incident investigation and configuration.
- [API and UI state contracts](./api-and-state.md) — frontend-facing data needs and loading/error behavior to agree with the backend.
- [P0 mock API contract](./mock-api/README.md) — provisional OpenAPI contract and JSON fixtures for starting frontend work with mocked data.
- [Service design alignment and status](./service-design-alignment.md) — proposal responsibilities, frontend endpoint coverage, implemented MVP v-1 status, and backend dependencies.
- [MVP v-1 backlog](../backlog/README.md) — import-ready work items with acceptance criteria, dependencies, and contributor checklists.

## Current starting point

The repository has an Angular 22.3 app with a local mock role-login flow, responsive role-aware navigation, overview and application registry/configuration, incident list and detail, investigation, decision, and audit views. These screens use the local mock API. The role preview is not production authentication, and the mock is not the proposed Spring Modulith backend.

## What to implement next

Follow the [roadmap](./roadmap.md) for sequencing, the [backlog](../backlog/README.md) for actionable items, and [service design alignment](./service-design-alignment.md) for backend dependencies. The main end-to-end frontend MVP flow is implemented; next work should prioritize contract reconciliation and integration readiness rather than rebuilding completed incident screens.

## Planning assumptions

- The backend owns telemetry collection/normalization, incident detection/correlation, AI investigation, policy evaluation, audit persistence, and notification delivery. Recommendations require human review; the proposal does not automate remediation execution.
- The frontend uses the platform's application API. External AI clients use the backend MCP interface; the browser does not connect to MCP directly.
- Local Docker Compose and cloud deployments should use the same frontend behavior with environment-specific API configuration.
- The proposal is still a draft. Production auth, API error/schema details, evidence controls, retention, update transport, model approval, and backend service implementation require owner confirmation.
