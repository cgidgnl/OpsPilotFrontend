# P0 mock API contract

## Status and purpose

This is a **local POC mock contract** for building and demoing the Angular MVP with representative data. It is not a confirmed platform API and must not be used to infer backend behavior. Role and state proposals are documented in the [recommended domain model](../domain-model.md). Product/backend/security review is needed before production integration, not for local mock development.

The contract covers the mock-backed POC flows:

1. Read the overview summary, source health, deployments, and incident snapshot.
2. Browse, search, and filter applications and environments.
3. Register, edit, and delete applications in the local mock registry.
4. Open an application and view its environment and related incident context.
5. Filter and page through the incident queue.
6. Open an incident and review lifecycle, evidence, investigation, and recommendation.
7. Preview a human approve/reject submission and show it pending; the mock never executes an action.

Integrations/configuration, chat, notifications, and feedback remain outside the current POC contract.

## Files

- [`openapi.yaml`](./openapi.yaml) — OpenAPI 3.1 proposal for the local POC endpoints.
- [`fixtures/`](./fixtures/) — JSON examples used by the OpenAPI examples.
- [`../../../tools/mock-api/server.mjs`](../../../tools/mock-api/server.mjs) — local Node mock server serving these fixtures.

## Proposed behavior

- The Angular POC currently targets `http://127.0.0.1:4301/api/v1`; replace this development constant with deployment configuration before production.
- The local mock does not authenticate users or enforce security. The role picker is for UI preview only; a production backend must authenticate and authorize every read and mutation.
- Application updates accept `name`, `description`, `ownerTeam`, and `runbookUrl`. Registration also accepts an `environments` array, so the application and its initial environment configurations are created together. The API generates the application UUID and `createdAt`, plus an `id` for each returned environment; callers cannot supply these fields. Duplicate application names return `409`.
- Successful registration returns `applicationId`, an `environments` array of `{id, name}`, and a `checks` map. These checks are deterministic mock outcomes for the UI; they do not contact application endpoints or external source services. A configured GitHub source uses the sample result `FAILED: repository not found`.
- Application environment configurations are managed under `/applications/{applicationId}/environments`. Create and update requests include endpoint paths, anomaly thresholds, Splunk/GitHub/Azure DevOps references, runbooks, notification targets, and enabled state. The API generates `environmentId`; names must be unique within an application. Only secret references are accepted; never send secret values to the browser or mock API.
- Source connector settings inside an environment are optional. The frontend can add, edit, or remove Splunk, GitHub, Azure DevOps, Loki, and Prometheus configuration; saving the environment persists the connector changes.
- Mock application mutations require `X-Mock-Role: platform-admin` or `X-Mock-Role: operator`. This only mirrors the POC role UI and is not production authorization.
- List pagination uses an opaque cursor. The client returns the next cursor unchanged and does not construct it.
- Timestamps are RFC 3339 UTC strings. Display timezone is a UI concern.
- Incident, investigation, recommendation-decision, and action-execution states are separate; see the [recommended domain model](../domain-model.md).
- Evidence is summarized and source-attributed. The mock does not include raw log/trace payloads.
- `POST /incidents/{incidentId}/decisions` records the user's decision request. A `202` response with `processingStatus: RECEIVED` means received, not approved by policy, executed, or completed. The UI refreshes incident detail or follows the supplied status URL for the final backend state.
- `Idempotency-Key` is proposed for decision submission. Confirm support and retention behavior with the backend.
- Error bodies use a common envelope for mock consistency. Actual HTTP status mapping and error codes require backend agreement.

## Mock state coverage

| UI state | Fixture or response |
| --- | --- |
| Overview with data | `fixtures/dashboard-summary.json` |
| Application registry | `fixtures/applications.json` |
| Application detail | `fixtures/application-detail-checkout-api.json` (representative contract example) |
| Application registration result | `fixtures/application-registration-response.json` |
| Environment choices | `fixtures/environments.json` |
| Incident list with results | `fixtures/incident-list.json` |
| Incident list with no results | `fixtures/incident-list-empty.json` |
| Incident detail with multiple evidence types | `fixtures/incident-detail.json` |
| Decision accepted and still pending | `fixtures/decision-accepted.json` |
| Forbidden | `fixtures/error-forbidden.json` |
| Field validation failure | `fixtures/error-validation.json` |
| Conflict/stale decision | `fixtures/error-conflict.json` |
| Service failure | `fixtures/error-service.json` |

## Production contract follow-up

Confirm the API prefix/version, auth mechanism, final enums and transitions, incident/application field definitions, evidence access/pagination, confidence representation, cursor semantics, decision idempotency behavior, async status retrieval, error schema, and live-update strategy before production integration. Track these in the [Phase 0 production decision log](../phase-0-requirements.md#production-decisions-to-track). They do not block the mock POC.

## Using the fixtures

The JSON files are sample response bodies. Start the local server from the repository root with `npm run mock:api`; it listens at `http://127.0.0.1:4301` by default. Set `MOCK_API_PORT` to change the port. The server uses Node built-ins and adds no runtime package dependency. It is bound to loopback and is intended for local development only.

The Angular POC reads from `http://127.0.0.1:4301/api/v1`. Start both the mock server and Angular app locally. This origin is a development constant and must be replaced with deployment configuration before production.

### Routes

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/api/v1/dashboard/summary` | Returns the dashboard fixture. |
| GET | `/api/v1/applications` | Returns mock applications; accepts `search`, `status`, and `environment` query filters. |
| POST | `/api/v1/applications` | Registers metadata and generates a UUID and `createdAt`. Rejects supplied server-managed fields. |
| GET | `/api/v1/applications/:applicationId` | Returns application detail with mock environments and related incidents. |
| PUT | `/api/v1/applications/:applicationId` | Updates editable metadata while preserving ID and creation time. |
| DELETE | `/api/v1/applications/:applicationId` | Deletes the application from the mock process memory. |
| GET | `/api/v1/environments` | Returns deployment environment choices and coverage. |
| GET | `/api/v1/incidents` | Filters and paginates the fixture incidents. Supports `status`, `severity`, `applicationId`, `environment`, `from`, `to`, `limit`, and opaque `cursor` query parameters. |
| GET | `/api/v1/incidents/:incidentId` | Returns the incident detail fixture plus decisions submitted during the current server process. |
| POST | `/api/v1/incidents/:incidentId/decisions` | Accepts `APPROVE` or `REJECT`, requires `Idempotency-Key`, returns `202` with `processingStatus: RECEIVED`, and records a timeline event in memory. It never executes an action. |

For deterministic role previews, send `X-Mock-Role: platform-admin`, `operator`, `engineer`, or `viewer` to incident detail; only the mock Engineer profile receives recommendation decision actions. The mock server defaults to `engineer` when this header is absent. Send `X-Mock-Role: viewer` (or another non-engineer role) to a decision request to receive `403`. For other error states, send `X-Mock-Response: forbidden` or `service` to read routes, and `validation` or `conflict` to the decision route. These headers are mock controls, not production API behavior or authentication.

Submitted decisions, idempotency records, and application CRUD changes exist only in memory and are cleared when the server restarts. The server is a local UI-development aid, not a substitute for backend authorization, persistence, policy evaluation, or action execution.

### Application registration payload

The form and POST request contain editable metadata and an optional array of environment configurations; IDs are generated by the API:

```json
{
  "name": "loans-service",
  "description": "Loan origination API",
  "ownerTeam": "lending",
  "runbookUrl": "https://wiki.example.com/runbooks/loans",
  "environments": []
}
```

The mock API creates the application with a generated UUID and timestamp, then returns the registration response containing `applicationId`, generated environment IDs and names, and simulated checks. Editing preserves the application `id` and `createdAt`; deleting removes the record from the current mock server process. Per-environment anomaly settings are configured within each entry in `environments`.

### Application environment configuration

Use the per-application environment endpoints to list, add, update, and delete configurations. A write request follows the environment shape supplied by the UI and omits the generated `environmentId`. Changes remain in mock-server memory until restart. The UI stores vault references as strings; it does not collect or return credential values.
