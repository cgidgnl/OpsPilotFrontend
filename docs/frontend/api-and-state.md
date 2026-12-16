# API and UI state contracts

This document records the browser-facing API boundary against the Dec 1, 2026 service proposal and the current MVP v-1 local mock. The proposal is a draft; endpoint coverage in the mock is not proof of backend implementation. See [service design alignment and status](./service-design-alignment.md).

## Browser API operations

The frontend calls public REST endpoints only. Proposal endpoints that accept SBA/Azure events and internal Spring events are backend integration points and must not be called by the browser.

| User flow | Method and path | Proposal / MVP v-1 behavior |
| --- | --- | --- |
| List applications | `GET /api/applications` | Implemented in mock and UI; proposal item 7. |
| Register application | `POST /api/registrations` | Mock/UI supports app plus one Production environment; proposal item 1 allows broader configuration. |
| Validate registration | `POST /api/registrations/validate` | Mock dry run; saves nothing; proposal item 2. |
| Read registration | `GET /api/registrations/{appId}` | Mock/UI uses full config to populate edit form; proposal item 3. |
| Update registration | `PUT /api/registrations/{appId}` | Mock/UI supports replacement while preserving generated ID; proposal item 4. |
| Pause/resume monitoring | `PATCH /api/applications/{appId}/status` | Mock endpoint; proposal item 5. |
| Re-test a connection | `POST /api/applications/{appId}/environments/{envId}/test/{source}` | Mock supports health, Splunk, GitHub, Azure DevOps; proposal item 6. |
| Read application/detail | `GET /api/applications/{appId}` | Mock/UI includes production environment and related incidents. |
| Incident queue | `GET /api/incidents?status=&application=&page=&size=` | Mock/UI supports filtering and paging; proposal item 10. |
| Incident detail | `GET /api/incidents/{id}` | Mock/UI displays incident state and processing stage; proposal item 11. |
| Investigation | `GET /api/incidents/{id}/investigation` | Mock/UI displays structured report, evidence references, recommendation, and unknowns; proposal item 12. |
| Decision | `POST /api/incidents/{id}/decision` | Mock/UI records `ACCEPTED`, `REJECTED`, or `NEEDS_MORE_INFO`; proposal item 13. It never executes a remediation. |
| Audit | `GET /api/incidents/{id}/audit` | Mock/UI displays notification and decision records; proposal item 14. |

Development API origin is `http://127.0.0.1:4301/api`; production uses `/api` by default. The mock also accepts legacy `/api/v1` paths for existing clients. The OpenAPI document describes mock endpoints and may contain paths not intended as the final backend contract.

## Proposal incident states

Keep the proposal's independent dimensions distinct:

- **Incident status:** `OPEN` or `CLOSED`.
- **Processing stage:** `DETECTED`, `COLLECTING`, `INDEXING`, `INVESTIGATING`, `AWAITING_REVIEW`, or `DECIDED`.
- **Investigation status:** `NOT_STARTED`, `RUNNING`, or `COMPLETED` in the proposed public response.
- **Decision:** `ACCEPTED`, `REJECTED`, or `NEEDS_MORE_INFO`. Accepted/rejected are final in the proposal; a second final decision returns `409`. Needs-more-info can return for further review.
- **Registration connection checks:** per source `OK` or a failure detail such as `FAILED: repository not found`.
- **Monitoring status:** active/enabled versus paused/disabled, separate from incident status.

Do not treat an incident processing stage as its lifecycle status. Do not imply that a recommendation or decision executes an action: the proposal requires human review and manual execution, and automatic action execution is out of scope.

## Error behavior

The proposal recommends `{ "code": "...", "message": "...", "details": ... }` with `400 VALIDATION_FAILED`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`/`APPLICATION_NOT_REGISTERED`, `409 CONFLICT`, and `500 INTERNAL_ERROR` plus correlation ID. The local mock uses its own consistent error envelope. Production adapter mapping must be confirmed before integration; preserve field-level validation where supplied and show a useful retry path only for safe operations.

## Request and view states

Represent request state explicitly:

```text
idle -> loading -> success(data) | success(empty) | partial(data, source failures)
                 | stale(data, last updated) | forbidden | error(retryable, message)
```

For writes:

```text
ready -> submitting -> completed(result) | validationError(fields)
                    | forbidden | conflict | failed(retryable, message)
```

The server response is authoritative. Refresh affected reads after mutations; avoid optimistic incident/decision state changes that can misrepresent server outcomes.

## Security and backend boundaries

- Authentication and authorization are backend responsibilities. The local role picker and mock role header are testing conveniences only.
- Browser source configuration stores secret references, never source credentials. The backend owns secret retrieval and read-only external-source access.
- The proposal calls for PII masking before evidence storage/AI processing. The frontend must honor server redaction and must not persist sensitive evidence in browser storage.
- The UI displays evidence links and source/time context. Evidence collection, anomaly detection, AI investigation, notification delivery, and audit persistence remain backend responsibilities.
- Confirm pagination semantics, freshness/update strategy, CORS/session/CSRF rules, and error mapping before live integration.
