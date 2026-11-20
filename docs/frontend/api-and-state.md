# API and UI state contracts

This document lists the frontend data needs to agree with the backend. The [P0 mock API contract](./mock-api/README.md) now provides a concrete provisional shape for the overview, incident queue/detail, and decision flow. Endpoint names, fields, enums, and transport in that mock contract are frontend proposals until the backend confirms them.

## Frontend read models to agree

| View | Data needed by the frontend |
| --- | --- |
| Overview | Platform/source health, incident counts by state/severity, recent deployments, freshness timestamps |
| Incident queue | Incident ID, summary, severity, status, application/environment, created/updated times, investigation state, pagination/filter metadata |
| Incident detail | Lifecycle events, related deployments, affected application/environment, evidence references, investigation status |
| Evidence | Source type, source identity, time range, observed time, freshness, payload/summary, link or drill-down capability |
| Investigation | Summary, confidence/uncertainty, findings, evidence references, generation/update time |
| Recommendation | Proposed action, rationale, risk, policy checks, required approval, status, execution outcome if any |
| Applications | Identity, environment, health, configured sources, freshness, related incident references |
| Integrations | Source type, connection/ingestion state, last successful check, non-secret configuration summary, validation detail |
| Audit and feedback | Actor, decision/event, timestamp, outcome, feedback status and association to incident/investigation |

The UI should not infer severity, confidence, policy approval, or action completion from free text. These should arrive as structured backend values.

## Mutations and authority

For configuration and approval operations, agree on:

- Which roles may submit each operation.
- Whether the operation is synchronous or returns a pending job/action identifier.
- How validation errors map to fields and how general service errors are represented.
- How idempotency and duplicate submission are handled.
- Which response is authoritative and how the UI learns the final result.
- What audit event is created and how it becomes visible in the timeline.

Approval in the browser is a user request. The backend must re-check authorization and policy and remain responsible for executing or rejecting any action.

## Live updates

Agree on one supported strategy for incident/action updates: polling, server-sent events, or WebSockets. The frontend should be able to show connection state, last refresh time, and stale data; it should refetch authoritative data after reconnect or a user action. Do not assume a transport until the backend confirms it.

## Common UI request-state model

Represent request state explicitly rather than treating every non-loaded state as empty:

```text
idle -> loading -> success(data)
                 -> success(empty)
                 -> partial(data, missing sources)
                 -> stale(data, lastUpdated)
                 -> error(retryable, message)
                 -> forbidden
```

For mutations:

```text
ready -> submitting -> accepted/pending -> completed(result)
                    -> validationError(fields)
                    -> forbidden
                    -> failed(retryable, message)
```

These are frontend presentation states. The actual server states and transitions must come from the API contract.

## Environment and security notes

- Configure the API origin per deployment environment; do not ship credentials in Angular assets.
- Treat logs, traces, and incident evidence as potentially sensitive. Follow backend access decisions and avoid unnecessary client-side persistence.
- Do not log tokens, credentials, or full sensitive evidence to the browser console.
- Keep MCP access on the backend/external-agent boundary. The browser uses the application API.
