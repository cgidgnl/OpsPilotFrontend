# Frontend implementation roadmap and status

This roadmap maps the Dec 1, 2026 Service Design Proposal draft to the current Angular MVP v-1. It reports frontend/mock status separately from backend implementation. The backend delivery order in the draft is Registry/Event Intake, Anomaly Detection/Splunk, GitHub/Azure evidence, Knowledge/Vector and Investigation, then Notification/Approval.

## Current status

- **P0 requirements and mock contract — Complete for MVP v-1.** Roles, data states, mock payloads, and endpoint contracts are documented. Backend/product/security decisions remain open for production integration.
- **Frontend shell and design foundation — Implemented.** Angular app shell, role preview, responsive navigation, Tailwind styling, light/dark mode, typography, and shared page states are present.
- **Registry/application frontend — Implemented against local mock.** Application create/read/update/delete, Production-only environment configuration, dry-run checks, health/source retests, monitoring state, and application details are available. No live probes or connectors run in the browser/mock.
- **Incident frontend — Implemented against local mock.** Incident queue/filtering, application-related incidents, incident detail, investigation, recommendation review, decision submission, and audit display are implemented. The mock records decisions in memory and does not execute actions.
- **Backend proposal — Draft / not implemented in this frontend repository.** The seven Spring Modulith modules, event handling, external integrations, AI, persistent audit, notifications, and production authorization are backend work. The draft itself says only Registry and Incident Handling are partly built in the prototype.
- **Next frontend work — Contract and integration readiness.** Reconcile MVP v-1 API shapes with the backend OpenAPI once available; validate production identity/session, authorization, error mapping, evidence redaction, and operational update behavior before switching away from the mock.

## Frontend phases mapped to proposal

| Phase | Frontend scope | Status | Backend dependency |
| --- | --- | --- | --- |
| 0. Requirements/contracts | Scope, roles, state glossary, endpoint/read model, mock fixtures, decision log | Complete for MVP v-1; proposal alignment documented | Owner confirmation before live integration |
| 1. Shell and access presentation | Navigation, role preview, responsive and accessible foundations | Implemented | Production identity and capability profile |
| 2. Registry | Application list/detail, registration/configuration, validation and source checks | Implemented against mock | Registry API items 1–7; draft permits multiple environments/runbooks beyond the MVP v-1 scope |
| 3. Incidents | Queue, filters, detail, investigation, decision, audit | Implemented against mock | Incident APIs items 10–14; live event flow and persisted data |
| 4. Live integration readiness | Configure API origin, map backend schemas/errors, auth, permissions, freshness and evidence access | Pending backend contract | API/auth/security approvals and deployed endpoints |
| 5. Notifications, chat, feedback | Future UI capabilities only if prioritized | Not implemented | Notification service, chat/MCP boundary, audit/feedback contract |

## Proposal delivery order (backend, for reference)

1. Registry and Event Intake; frontend registration and configuration (Registry UI is implemented against mock).
2. Move anomaly detection out of Spring Boot Admin; add Splunk collection.
3. Add GitHub and Azure DevOps collection, PII masking, and retention cleanup.
4. Add Knowledge/Vector, then AI Investigation.
5. Add notifications, human approval/decision persistence, and audit.

SBA remains the external trigger in the proposal. Its `POST /api/events/spring-admin` event ingestion is backend-to-backend; the Angular application must not invoke it. Whether Azure DevOps failure webhooks should open incidents remains an open proposal question.

## Completion gates

- Keep mock and production data access behind typed services and environment-based API configuration.
- Confirm production schemas, auth/capability rules, error codes, pagination, evidence access/redaction, and update/freshness strategy against the backend contract.
- Verify accessible keyboard/focus behavior, status announcements, responsive layouts, and readable typography during feature changes.
- Preserve the boundary that recommendations are not executed actions and all consequential operations are authorized and audited by the backend.
