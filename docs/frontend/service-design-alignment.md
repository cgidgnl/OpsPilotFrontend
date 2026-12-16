# Service design proposal alignment and status

**Source:** *OpsPilot AI Service Design Proposal (Draft)*, dated Dec 1, 2026. This is a draft and explicitly excludes UI design, production sizing, and client security approval. It says Registry and Incident Handling are partly built in the prototype; it does not claim the remaining services are built. This file maps that proposal to the Angular frontend and local mock as of Dec 16, 2026.

## Architecture boundary

The proposal describes a single Spring Modulith application with seven internal modules. The Angular app is a separate browser client. Internal Spring events, scheduled/backend event intake, data collection, AI execution, and persistence belong to the service; the browser reads public REST APIs and submits configuration or human decisions.

```mermaid
flowchart LR
  Sources[Spring Boot Admin and source systems] -->|events / read-only collection| Backend[Spring Modulith platform]
  Backend --> Registry[Registry]
  Backend --> Intake[Event Intake]
  Backend --> Anomaly[Anomaly Detection]
  Backend --> Evidence[Evidence Collection]
  Backend --> Knowledge[Knowledge and Vector]
  Backend --> Investigation[Investigation]
  Backend --> Approval[Notification and Approval]
  Browser[Angular frontend] <-->|public REST API| Backend
  Mock[Local mock API] <-->|same UI data-access boundary| Browser
```

## Backend module status in the proposal

| Module | Responsibility in draft | Proposal status | Frontend relation |
| --- | --- | --- | --- |
| Registry | Application/environment configuration, thresholds, connection checks | Partly built (basic CRUD/probe) | Registration, application detail, configuration and simulated check UX implemented against mock. |
| Event Intake | Receive/validate SBA events; open/update incidents; deduplicate | Partly built (alert endpoint/dedup) | Incident UI consumes resulting records. Browser does not submit SBA events. |
| Anomaly Detection | Evaluate configured thresholds; confirm/clear anomaly | New; logic currently in SBA should move | Frontend displays outcomes; it does not evaluate telemetry. |
| Evidence Collection | Read Splunk, GitHub, Azure DevOps after confirmed anomaly | New; Splunk partly built | Frontend displays source status and evidence references; no direct connectors. |
| Knowledge and Vector | Chunk/index evidence and runbooks; pgvector similarity search | New | No vector/indexing UI or backend implementation in this repo. |
| Investigation | Spring AI cause/action report with evidence references and uncertainty | New | Investigation report view implemented against mock; generation remains backend work. |
| Notification and Approval | Send summaries; record engineer decision and audit | New | Decision/audit display and mock decision write implemented; production notifications and durable audit remain backend work. |

“Implemented against mock” is frontend coverage only. It does not change the proposal's backend status.

## API alignment

The first seven frontend-facing operations in the supplied service design are Registry operations:

| # | Operation | UI/mock status |
| --- | --- | --- |
| 1 | `POST /api/registrations` — register app with environments, sources and notification targets | Implemented against mock. MVP v-1 sends one Production environment and generated IDs are returned. |
| 2 | `POST /api/registrations/validate` — dry-run connection checks, save nothing | Implemented against mock; simulated check results only. |
| 3 | `GET /api/registrations/{appId}` — read full registration for editing | Implemented against mock. |
| 4 | `PUT /api/registrations/{appId}` — update registration | Implemented against mock. |
| 5 | `PATCH /api/applications/{appId}/status` — pause/resume monitoring | Implemented against mock. |
| 6 | `POST /api/applications/{appId}/environments/{envId}/test/{source}` — retest one source | Implemented against mock for health, Splunk, GitHub, and Azure DevOps. |
| 7 | `GET /api/applications` — list registered applications | Implemented against mock and application list UI. |

The proposal's incident-facing operations 10–14 also have mock/UI coverage: list, detail, investigation, decision, and audit. Their backend availability is not established by this frontend repository. Full paths and response shapes are in [API and UI state contracts](./api-and-state.md) and [mock API documentation](./mock-api/README.md).

The proposal's `POST /api/events/spring-admin` and optional Azure DevOps event endpoint are backend-to-backend intake points. Spring application events (for example `MetricEventReceived`, `AnomalyConfirmed`, and `EvidenceCollected`) are internal module messages; none are browser APIs.

## Contract and product deltas

| Area | Service proposal | Current frontend MVP v-1 | Follow-up before live integration |
| --- | --- | --- | --- |
| Environments | One or more environments | Exactly one Production environment (`prod`) | Confirm whether production UI must support multiple environments. |
| Runbook configuration | Application/environment runbook URLs | Runbook URL fields removed per accepted UX direction | Confirm if service should accept/use runbooks without frontend editing. |
| Source choices | Splunk, GitHub, Azure DevOps; architecture also names other pluggable sources | Environment form exposes Splunk, GitHub, Azure DevOps; Loki/Prometheus options hidden | Agree supported source schema and visibility policy. |
| Registration checks | Real validation of connections on backend | Deterministic simulated mock outcomes | Wire to backend and render partial failures without implying live checks. |
| Incident lifecycle | `OPEN`/`CLOSED` status; separate processing stage | Mock/UI follows that split | Confirm exact deployed schema and how/when `CLOSED` is reached. |
| Decision | `ACCEPTED`, `REJECTED`, `NEEDS_MORE_INFO`; final decisions conflict | Mock records decisions in memory, enforces preview role | Confirm identity/authorization, comment rules, idempotency, and durable audit behavior. |
| Evidence | Mask PII before storage/AI; read-only source access; proposal suggests 30-day retention | UI shows summaries/links from fixtures; no live data | Approve redaction, retention, access, and evidence-link semantics. |
| Auth | SBA open auth and frontend authentication are unresolved in draft | Role picker and `X-Mock-Role` are local preview controls | Decide OIDC/session, permissions, CORS/CSRF, and service identities. |
| AI/knowledge | Local model default for bank; embeddings/model approval unresolved | Mock investigation text only | Approve embedding/vector location and local LLM/model. |

## Proposal open questions to carry forward

- Whether production evidence may be embedded, which embedding model is approved, and where vectors are stored.
- Which local LLM is approved and how investigation claims are validated against evidence.
- Evidence retention period (30 days is a proposal, not an approved policy).
- Whether Azure DevOps pipeline failure webhooks open incidents or are evidence only.
- SBA identity/registration naming and whether the five-minute polling/detection delay is acceptable.
- Frontend/backend authentication and security review, explicitly not completed by the draft.

The proposal also states that PII must be masked before storage/AI, external systems are read-only, incident event consumers must be idempotent, every investigation claim should cite evidence, and no remediation action should run automatically. These are service requirements; the frontend must preserve the distinctions in its presentation and never imply an action ran when only a recommendation or decision exists.

## Recommended next frontend work

1. Obtain the backend's current OpenAPI/schema and compare it with the local mock contract, especially registration's environment/runbook delta and incident stage/error fields.
2. Connect typed Angular data-access services to the approved API origin without changing the existing mock-first development mode.
3. Implement production session/capability handling only after the backend auth contract is agreed; remove mock role headers from production behavior.
4. Confirm evidence access/redaction and update/freshness strategy, then reconcile UI states against backend responses.
5. Keep chat, external notifications, feedback, and action execution out of scope until their API and product requirements are approved.
