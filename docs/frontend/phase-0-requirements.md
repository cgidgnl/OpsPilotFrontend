# Phase 0 — Frontend requirements and readiness

**Status:** Complete for mock-backed frontend development. This document records frontend requirements; it does not certify backend services. The Dec 1, 2026 service proposal is a draft. See [service design alignment/status](./service-design-alignment.md); production integration decisions remain open.

## Purpose

Phase 0 records a recommended product and integration model so the frontend can build a coherent proof of concept without waiting for platform services. For the POC, documented roles, states, and mock API payloads are provisional defaults. Product, backend, and security approval is required before connecting to live APIs, real identity, protected evidence, or consequential actions.

## Desired outcome

At the end of Phase 0, the product, frontend, and backend owners can answer:

1. Who uses the web dashboard, and what can each role see or do?
2. How does an engineer move from an application or alert to an incident decision?
3. Which structured data does each page need, and which API operation supplies it?
4. How are loading, missing, stale, restricted, and failed data shown?
5. Which decisions remain open, who owns them, and do any block the first implementation phase?

## Scope boundary

Phase 0 covers requirements for the Angular frontend and its contracts with the platform API. It does not specify or implement telemetry ingestion, anomaly detection, incident correlation, AI analysis, policy evaluation, audit persistence, notification delivery, or remediation execution. Those are backend capabilities; the frontend requirements describe how the UI consumes and presents their results.

## Recommended actors and permissions

The local frontend uses four personas—Platform admin, Operator, Engineer, Viewer—backed by mock capabilities. External AI agents/API clients are separate machine identities, not dashboard login roles. Production identity and capability behavior require product/backend/security confirmation. The current Angular role picker is a local-only preview using mock profiles.

The recommended separation keeps `recommendation:decide` as an explicit grant rather than an automatic privilege of administrator/operator roles. Backend authorization remains authoritative.

## Frontend requirements

Priorities: **P0** defines the mock-backed MVP; **P1** is required before the phase that uses it; **P2** is a later enhancement unless product owners elevate it. Use the proposal-aligned mock contract and fixtures for POC acceptance; owner approval remains a production integration follow-up.

| ID | Priority | Requirement | Acceptance criteria |
| --- | --- | --- | --- |
| FR-01 | P0 | The UI shall provide an incident investigation path from the overview or incident list to an incident detail view. | The agreed flow names each page, user action, and API read needed to reach the incident. |
| FR-02 | P0 | The incident detail shall distinguish lifecycle events, evidence, investigation findings, recommendations, user decisions, and action outcomes. | Product owners approve the content hierarchy and define the structured fields for each group. |
| FR-03 | P0 | The UI shall identify evidence source and relevant time/freshness context. | Each evidence category has agreed source, observed-at/time-range, and freshness fields or an explicit unavailable state. |
| FR-04 | P0 | The UI shall distinguish recommendation from approval, execution, and completed outcome. | The incident lifecycle and recommendation/action state transitions are documented; no UI label suggests execution occurred before the API confirms it. |
| FR-05 | P0 | The UI shall reflect role permissions for actions and configuration. | Permission matrix defines visible, read-only, disabled, or unavailable behavior for each protected operation. The API still enforces permissions. |
| FR-06 | P0 | Every data-driven view shall define loading, successful-with-data, successful-empty, partial, stale, forbidden, and service/network failure states. | A page-state inventory maps each state to user-visible text, retry behavior, and whether previously loaded data remains visible. |
| FR-07 | P0 | Mutation flows shall define validation, pending, success, forbidden, and failure behavior. | Configuration and decision actions specify confirmation needs, duplicate-submit behavior, field errors, retry safety, and authoritative result handling. |
| FR-08 | P0 | The UI shall expose the main product areas through a reviewed route/navigation structure. | Product owners approve the Phase 1 navigation and route names, including the incident detail deep link. |
| FR-09 | P1 | Users shall be able to filter and sort the incident queue by agreed incident fields. | Filter and sort fields, URL persistence, default ordering, and empty-results behavior are documented before Phase 3. |
| FR-10 | P1 | Users shall be able to review application and integration health with data coverage/freshness cues. | Required health indicators and their source fields are agreed before Phases 2 and 5. |
| FR-11 | P1 | Authorized engineers shall be able to submit an approval or rejection and see the authoritative result. | API semantics specify required payload, permission response, pending state, final outcome, and audit linkage before Phase 4. |
| FR-12 | P2 | The UI may provide chat, notifications, audit browsing, and investigation feedback. | Each capability has an owner, user flow, API contract, privacy rules, and an agreed delivery phase before implementation. |

## Required domain definitions

For the POC, use the recommended glossary and fixture states as mock data. Product and backend owners must publish or approve the production glossary and state definitions before live integration:

- Incident identity, summary, severity, status, timestamps, affected application/environment, and assignment if applicable.
- Incident lifecycle and valid transitions, including whether users can change status directly.
- Investigation lifecycle, including queued/running/completed/failed or the actual backend states.
- Evidence categories (logs, metrics, traces, deployment events, application context), source identity, time window, freshness, and access restrictions.
- Recommendation/action lifecycle, risk classification, confidence/uncertainty, policy checks, approval requirement, execution state, and result.
- Integration health and data coverage; define the difference between disconnected, degraded, delayed, unsupported, and healthy if applicable.
- Audit event actor, operation, timestamp, result, and relationship to an incident/recommendation.

For the current proposal, model incident `status` (`OPEN`/`CLOSED`) separately from processing `stage` (`DETECTED`, `COLLECTING`, `INDEXING`, `INVESTIGATING`, `AWAITING_REVIEW`, `DECIDED`), investigation status (`NOT_STARTED`, `RUNNING`, `COMPLETED`), and decision (`ACCEPTED`, `REJECTED`, `NEEDS_MORE_INFO`). The mock UI uses explicit fixture values and does not infer states from summary text. See [domain model](./domain-model.md).

## API and data contract requirements

For each Phase 1–5 page, record the API operation, request parameters, response example, error example, authorization requirement, and freshness/update behavior. At minimum, align on:

| Contract area | Decisions/examples required |
| --- | --- |
| Overview | Health summary, incident counts, time window, update timestamp, partial-source behavior |
| Incident list | Filters, sort fields, pagination/cursor, stable identifiers, total/next-page semantics |
| Incident detail | Lifecycle events, related deployment/application, investigation state, links to evidence |
| Evidence | Source, time range, timestamp, payload/summary shape, size limits, pagination, sensitive data access |
| Investigation and recommendations | Status, summary, confidence representation, evidence references, risk, policy checks, approval state |
| Decisions/actions | Approve/reject payloads, confirmation/idempotency behavior, asynchronous job IDs, final result retrieval |
| Applications/integrations | Health and coverage schema, configuration reads/writes, validation errors, secret-field behavior |
| Errors | Stable codes, field-level validation, forbidden/not-found/conflict/rate-limit/service error semantics |
| Updates | Polling/SSE/WebSocket choice, event identity/order, reconnect and replay behavior, or polling interval/freshness expectations |

For local Docker Compose and cloud deployment, define how the Angular app receives the API origin and any non-secret environment configuration. No credentials or secrets may be embedded in browser assets. Confirm CORS, cookie/token strategy, CSRF expectations where relevant, and the local development origin with the backend/security owners.

## UX and accessibility requirements

Before feature development, agree on:

- The primary desktop layout and narrow-screen behavior for the navigation, incident queue, evidence panels, and approval controls.
- A visual language for severity, lifecycle status, recommendation risk, and source health that does not rely on color alone.
- Keyboard interaction and focus handling for navigation, filters, dialogs, evidence expansion, and confirmation flows.
- How async state changes are announced to assistive technology, including action results and refreshed incident state.
- Content rules for timestamps/time zones, long log entries, empty states, stale data, partial evidence, and sensitive values.
- **Readable type scale:** use a 16px default text size, 14px minimum for body/supporting copy, and 12px minimum for labels/metadata. Dense tables may use 13px only after review; essential text must not fall below 12px. Preserve browser zoom and avoid fixed heights that clip enlarged text.
- The product's accessibility target (proposed: WCAG 2.2 AA) and how conformance will be checked during implementation.

The target level is a proposal for sign-off, not a claim that the current scaffold or future app has been audited.

## Security and privacy requirements for the UI

- The browser uses the platform application API; external AI agents use backend interfaces such as MCP.
- The backend makes and enforces authorization decisions. Hiding a control is not a security boundary.
- Document which evidence fields may contain secrets, personal data, or other restricted content and how the UI should mask, omit, or reveal them.
- Do not persist sensitive incident evidence in local storage or log tokens/credentials/evidence payloads to the console.
- Define session expiration behavior, access-denied behavior, and whether API data may remain visible after a role/session change.
- Define confirmation requirements for consequential operations and ensure the UI communicates the target application/environment and proposed action.

## Phase 0 deliverables

1. Recommended user/role and permission matrix for the POC, based on [domain-model.md](./domain-model.md).
2. Proposed route map and page-level user stories for Overview, Incidents, Incident Detail, Applications, Integrations, and Settings.
3. Incident, investigation, evidence, recommendation, action, and integration state glossary.
4. [Provisional P0 mock API contract](./mock-api/README.md) with representative success, empty, partial, forbidden, validation, conflict, and service-failure payloads, reviewed with backend owners before treating it as authoritative.
5. Interaction notes or low-fidelity wireframes for the incident investigation/decision path and configuration path.
6. UI state inventory and accessibility/security requirements.
7. Decision log containing unresolved questions, accountable owner, due phase, and whether the question blocks implementation.

## Production decisions to track

The open items below are production integration follow-ups. They do not block the mock-first POC or the frontend MVP when the agreed fixtures are used. Keep each item assigned to a named owner and target date before replacing mocks with platform services.

Use this table as a working production decision log. Assign named owners and target dates before replacing local mocks with platform services.

| Decision / proposal open item | Owner | Needed by (production) | Blocks (production) |
| --- | --- | --- | --- |
| Identity provider/session and capability profile endpoint | Product/backend/security; recommend OIDC with backend-managed session | Phase 1 | Production login and protected API calls |
| Final role names and role-to-capability mapping | Product/backend/security; see recommended four-persona model | Phase 1 | Production authorization and role presentation |
| Incident/investigation/recommendation/execution enums | Product/backend; see separate state machines in domain model | Phase 1 | Incident UI contract |
| Application API endpoint and payload contract | Backend; OpenAPI is a provisional mock contract | Phase 1 | Real data integration |
| Live update transport and stale-data expectation | Backend/product; polling is simplest initial fallback if push is unavailable | Phase 3 | Incident freshness behavior |
| Evidence access and redaction rules | Security/backend; viewer sees summaries by default | Phase 4 | Evidence UI |
| Approval/action semantics, idempotency, reason rules, and result retrieval | Backend/product; approval must not imply execution | Phase 4 | Human decision flow |
| Integration credential handling and editable fields | Backend/security; secrets are write-only from the browser | Phase 5 | Integration configuration |
| Chat, notifications, audit, and feedback scope | Product | Phase 6 | Phase 6 prioritization |
| Accessibility target and review method | Product/design | Phase 1 | UI acceptance approach |
| Permission to embed production evidence; approved embedding model/vector store | Security/platform | Before Knowledge/Vector | Knowledge indexing |
| Approved local LLM/model and operating constraints | Security/platform/AI | Before Investigation | Investigation generation |
| Evidence retention period (proposal suggests 30 days) | Product/security | Before Evidence Collection | Retention and history expectations |
| Whether Azure DevOps pipeline failure webhook opens incidents or supplies evidence only | Backend/product | Before Event Intake integration | Event source behavior |
| SBA service identity/registration naming and acceptable five-minute detection delay | Platform/backend/product | Before live event integration | Trigger setup and freshness expectations |

## POC readiness

The frontend POC can proceed using the recommended role/state model and local mock API. Review the behavior against fixtures and record product feedback as it becomes available. No external sign-off is required to build or demo the mock-backed frontend.

## Proposal-specific contract notes

- The Registry and incident browser endpoints are summarized in [API and UI state contracts](./api-and-state.md). The local OpenAPI/mock may include additional UI-specific endpoints.
- Event Intake endpoints and Spring events are backend integration points; the Angular browser must not invoke them.
- The proposal permits multiple environments and runbook URLs. The accepted frontend POC supports only Production and omits Runbook URL fields; resolve this delta before live registration integration.
- The proposal excludes UI design, production sizing, and client security approval. It describes Registry and Incident Handling as partly built; the other backend capabilities are new/proposed in that draft.
- Cross-cutting proposal requirements include read-only external access, secret references instead of secret values, PII masking before evidence storage/AI, evidence traceability, idempotent event consumers, and no automatic remediation execution.

## Production integration gate

Before connecting the frontend to production services, complete the following:

- P0 requirements are reviewed by product, frontend, and backend owners.
- The core incident investigation and human decision flow is agreed and its role restrictions are explicit.
- The required read and mutation contracts have representative payloads and error semantics; deferred contracts have named owners and do not block Phase 1.
- The route map, page-state inventory, and data freshness/update strategy are documented.
- Local/cloud API configuration and browser security boundaries are agreed.
- UX, accessibility, and evidence privacy expectations are recorded.
- Every remaining question has an owner, target phase, and explicit blocking status.
- Product, backend, and security owners approve the live API, identity, authorization, evidence, and action contracts.
