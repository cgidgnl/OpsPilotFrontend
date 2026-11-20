# P0 mock API contract

## Status and purpose

This is a **provisional frontend mock contract**, created to make Phase 0 concrete and let frontend work begin against stable examples. It is not a confirmed platform API and must not be used to infer backend behavior. Role and state proposals are documented in the [recommended domain model](../domain-model.md). Review endpoint names, state values, permissions, and response semantics with product/backend/security owners before integration.

The contract covers only the P0 browser flow:

1. Read the overview summary.
2. Filter and page through the incident queue.
3. Open an incident and review lifecycle, evidence, investigation, and recommendation.
4. Submit a human approve/reject decision and show that it is pending until the backend confirms the outcome.

Applications, integrations/configuration, chat, notifications, and feedback remain out of this first mock contract.

## Files

- [`openapi.yaml`](./openapi.yaml) — OpenAPI 3.1 proposal for the P0 endpoints.
- [`fixtures/`](./fixtures/) — JSON examples used by the OpenAPI examples.
- [`../../../tools/mock-api/server.mjs`](../../../tools/mock-api/server.mjs) — local Node mock server serving these fixtures.

## Proposed behavior

- API origin is supplied by environment configuration; no credentials are included in the contract or fixtures.
- Authentication is session/token context established outside the request body. The backend authorizes every read and mutation.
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
| Incident list with results | `fixtures/incident-list.json` |
| Incident list with no results | `fixtures/incident-list-empty.json` |
| Incident detail with multiple evidence types | `fixtures/incident-detail.json` |
| Decision accepted and still pending | `fixtures/decision-accepted.json` |
| Forbidden | `fixtures/error-forbidden.json` |
| Field validation failure | `fixtures/error-validation.json` |
| Conflict/stale decision | `fixtures/error-conflict.json` |
| Service failure | `fixtures/error-service.json` |

## Decisions still needed

Confirm the API prefix/version, auth mechanism, final enums and transitions, incident field definitions, evidence access/pagination, confidence representation, cursor semantics, decision idempotency behavior, async status retrieval, error schema, and live-update strategy. Track each unresolved item in the [Phase 0 requirements decision log](../phase-0-requirements.md#open-decisions-to-track).

## Using the fixtures

The JSON files are sample response bodies. Start the local server from the repository root with `npm run mock:api`; it listens at `http://127.0.0.1:4301` by default. Set `MOCK_API_PORT` to change the port. The server uses Node built-ins and adds no runtime package dependency. It is bound to loopback and is intended for local development only.

The Angular app is not wired to this server yet. Configure the frontend API origin in a later implementation task; do not point a production build at this mock.

### Routes

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/api/v1/dashboard/summary` | Returns the dashboard fixture. |
| GET | `/api/v1/incidents` | Filters and paginates the fixture incidents. Supports `status`, `severity`, `applicationId`, `environment`, `from`, `to`, `limit`, and opaque `cursor` query parameters. |
| GET | `/api/v1/incidents/:incidentId` | Returns the incident detail fixture plus decisions submitted during the current server process. |
| POST | `/api/v1/incidents/:incidentId/decisions` | Accepts `APPROVE` or `REJECT`, requires `Idempotency-Key`, returns `202` with `processingStatus: RECEIVED`, and records a timeline event in memory. It never executes an action. |

For deterministic role previews, send `X-Mock-Role: platform-admin`, `operator`, `engineer`, or `viewer` to incident detail; only the mock Engineer profile receives recommendation decision actions. The mock server defaults to `engineer` when this header is absent. Send `X-Mock-Role: viewer` (or another non-engineer role) to a decision request to receive `403`. For other error states, send `X-Mock-Response: forbidden` or `service` to read routes, and `validation` or `conflict` to the decision route. These headers are mock controls, not production API behavior or authentication.

Submitted decisions and idempotency records exist only in memory and are cleared when the server restarts. The server is a local UI-development aid, not a substitute for backend authorization, persistence, policy evaluation, or action execution.
