# P0 mock API contract

## Status and purpose

This is the **local MVP v-1 mock contract** for the Angular application with representative data. It is not a confirmed platform API and must not be used to infer backend behavior. It is aligned with the Dec 1, 2026 draft service proposal where applicable; see [alignment/status](../service-design-alignment.md) and [domain model](../domain-model.md).

The contract covers the mock-backed MVP v-1 flows:

1. Read the overview summary, source health, deployments, and incident snapshot.
2. Browse, search, and filter applications and environments.
3. Validate, register, read, and update complete application registrations; pause/resume monitoring and retest configured sources.
4. Open an application and view its environment and related incident context.
5. Filter and page through the incident queue.
6. Open an incident and review its status, investigation, source evidence, and unknowns.
7. Record an authorized human decision and review notification/decision audit history; the mock never executes an action.

Live connector execution, chat, outbound notifications, and feedback remain outside the current MVP v-1 contract. Registry configuration and simulated connector checks are included.

## Files

- [`openapi.yaml`](./openapi.yaml) — OpenAPI 3.1 contract for the local MVP v-1 endpoints.
- [`applications-swagger.yaml`](./applications-swagger.yaml) — converted Swagger/OpenAPI YAML for the standalone application resource specification.
- [`fixtures/`](./fixtures/) — JSON examples used by the OpenAPI examples.
- [`../../../tools/mock-api/server.mjs`](../../../tools/mock-api/server.mjs) — local Node mock server serving these fixtures.

## Swagger UI

Run `npm run swagger` and open `http://127.0.0.1:4302/` to browse the standalone application specification. Set `SWAGGER_PORT` to change the port. The UI is local-only and does not provide an API: **Try it out** sends requests to `http://localhost:8090`, as specified in the document. That backend must be running and allow cross-origin requests from the Swagger UI origin. This specification differs from the local frontend mock contract.

## Proposed behavior

- The Angular development configuration targets `http://127.0.0.1:4301/api`. The production build uses the relative `/api` prefix; configure `src/environments/environment.production.ts` for deployments with a different API origin or prefix.
- The local mock does not authenticate users or enforce security. The role picker is for UI preview only; a production backend must authenticate and authorize every read and mutation.
- Registration uses `POST /registrations` with an `application` object and exactly one production environment. The UI labels it **Production** and sends `name: "prod"`; the API rejects other environment names and generates IDs. `POST /registrations/validate` runs simulated checks without saving anything. `GET` and `PUT /registrations/{applicationId}` read and replace the complete registration. Duplicate application names return `409`.
- Successful registration returns `applicationId`, an `environments` array of `{id, name}`, and a `checks` map. These checks are deterministic mock outcomes for the UI; they do not contact application endpoints or external source services. A configured GitHub source uses the sample result `FAILED: repository not found`.
- Application environment configurations are managed under `/applications/{applicationId}/environments`. Each application has exactly one Production environment in MVP v-1 (`name: "prod"`). Create and update requests include endpoint paths, anomaly settings, supported source references, notification targets, and enabled state. The API generates `environmentId`. Only secret references are accepted; never send secret values to the browser or mock API.
- The current environment form supports Splunk, GitHub, and Azure DevOps configuration. Loki and Prometheus add-source options are not shown in the current UI. Runbook URL fields and non-production environments are also omitted from MVP v-1 scope, although the service proposal describes them.
- Mock application mutations require `X-Mock-Role: platform-admin` or `X-Mock-Role: operator`. This only mirrors the MVP v-1 role preview and is not production authorization.
- List pagination uses an opaque cursor. The client returns the next cursor unchanged and does not construct it.
- Timestamps are RFC 3339 UTC strings. Display timezone is a UI concern.
- Incident, investigation, recommendation-decision, and action-execution states are separate; see the [recommended domain model](../domain-model.md).
- Evidence is summarized and source-attributed. The mock does not include raw log/trace payloads.
- `GET /incidents/{incidentId}` returns incident identity and processing stage. Investigation and audit history are read from `/investigation` and `/audit` subresources.
- `POST /incidents/{incidentId}/decision` records `ACCEPTED`, `REJECTED`, or `NEEDS_MORE_INFO` with a comment and returns `201` with the signed-in actor and timestamp. The mock enforces the Engineer role. A final accepted/rejected decision prevents another decision; `NEEDS_MORE_INFO` can be followed by another review. The mock only records a decision and never executes an action.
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
| Incident processing stage | `fixtures/incident-detail.json` |
| Completed investigation with evidence and unknowns | `fixtures/incident-investigation.json` |
| Incident notification audit history | `fixtures/incident-audit.json` |
| Forbidden | `fixtures/error-forbidden.json` |
| Field validation failure | `fixtures/error-validation.json` |
| Conflict/stale decision | `fixtures/error-conflict.json` |
| Service failure | `fixtures/error-service.json` |

## Production contract follow-up

Confirm the API prefix/version, auth mechanism, final enums and transitions, incident/application field definitions, evidence access/pagination, confidence representation, cursor semantics, decision idempotency behavior, async status retrieval, error schema, and live-update strategy before production integration. Track these in the [Phase 0 production decision log](../phase-0-requirements.md#production-decisions-to-track). They do not block MVP v-1 development.

## Using the fixtures

The JSON files are sample response bodies. Start the local server from the repository root with `npm run mock:api`; it listens at `http://127.0.0.1:4301` by default. Set `MOCK_API_PORT` to change the port. The server uses Node built-ins and adds no runtime package dependency. It is bound to loopback and is intended for local development only.

The Angular development build reads from `http://127.0.0.1:4301/api`. Start both the mock server and Angular app locally. The mock accepts `/api` and legacy `/api/v1` paths. The production build uses the relative `/api` prefix, configurable in `src/environments/environment.production.ts`.

### Routes

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/api/v1/dashboard/summary` | Returns the dashboard fixture. |
| GET | `/api/v1/applications` | Returns mock applications; accepts `search`, `status`, and `environment` query filters. |
| POST | `/api/v1/registrations` | Saves application metadata and environments together; returns generated IDs and simulated source checks. |
| POST | `/api/v1/registrations/validate` | Dry-runs every configured connection and persists nothing. |
| GET | `/api/v1/registrations/:applicationId` | Returns the full registration for the edit form, including environment/source settings and monitoring state. |
| PUT | `/api/v1/registrations/:applicationId` | Replaces registration metadata and environments while preserving the application ID. |
| PATCH | `/api/v1/applications/:applicationId/status` | Pauses or resumes monitoring with `{ "enabled": boolean, "reason": string }`. |
| POST | `/api/v1/applications/:applicationId/environments/:environmentId/test/:source` | Retests `health`, `splunk`, `github`, or `azure-devops`; mock result only. |
| GET | `/api/v1/applications/:applicationId` | Returns application detail with mock environments and related incidents. |
| DELETE | `/api/v1/applications/:applicationId` | Deletes the application from the mock process memory. |
| GET | `/api/v1/environments` | Returns deployment environment choices and coverage. |
| GET | `/api/incidents` | Returns incident records with `id`, `application`, `environment`, `type`, `status`, `openedAt`, `eventCount`, and `summary`. Supports the proposal's `status`, `application`, `page`, and `size` query parameters. |
| GET | `/api/incidents/:incidentId` | Returns incident status, stage, sources, application, and event count. |
| GET | `/api/incidents/:incidentId/investigation` | Returns likely cause, confidence, evidence links, recommended action, and unknowns. |
| POST | `/api/incidents/:incidentId/decision` | Accepts `ACCEPTED`, `REJECTED`, or `NEEDS_MORE_INFO` plus a comment; returns `201` and records the decision in mock audit state. |
| GET | `/api/incidents/:incidentId/audit` | Returns notification and decision audit entries. |

For deterministic role previews, send `X-Mock-Role: platform-admin`, `operator`, `engineer`, or `viewer` to incident routes. The mock Engineer can record a decision; other roles receive `403`. For read errors, send `X-Mock-Response: forbidden` or `service`; for decision errors, send `validation`, `conflict`, or `service`. These headers are mock controls, not production authentication. Decision value/state behavior is summarized in the [domain model](../domain-model.md).

Submitted decisions and application CRUD changes exist only in memory and are cleared when the server restarts. The server is a local UI-development aid, not a substitute for backend authorization, persistence, policy evaluation, or audit. Recommended actions remain manual; the mock does not execute them.

### Application registration payload

The form submits application metadata and at least one environment. The API generates IDs:

```json
{
  "application": {
    "name": "loans-service",
    "description": "Loan origination API",
    "ownerTeam": "lending",
    "criticality": "MEDIUM"
  },
  "environments": [{ "name": "prod", "baseUrl": "https://loans.example.com" }]
}
```

The sample is abbreviated; each environment must include the complete environment configuration in the OpenAPI schema. The mock API returns `applicationId`, generated environment IDs and names, and simulated checks. Editing preserves the application ID and creation time. Per-environment anomaly settings are configured within each entry in `environments`.

### Application environment configuration

Use the per-application environment endpoints to list, add, update, and delete configurations. A write request follows the environment shape supplied by the UI and omits the generated `environmentId`. Changes remain in mock-server memory until restart. The UI stores vault references as strings; it does not collect or return credential values.
