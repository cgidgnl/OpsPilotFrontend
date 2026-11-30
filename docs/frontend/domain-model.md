# Recommended frontend roles and operational states

**Status:** Recommended frontend contract, ready for product/backend/security review. It is a proposal derived from the supplied system design, not a declaration that the backend already implements these roles or transitions.

## Authentication recommendation

For production, use the organization's identity provider with OIDC. Prefer a backend-managed secure session when the platform architecture supports it; otherwise agree on a short-lived token flow with the backend/security team. The frontend should receive the authenticated user's display identity and effective capabilities from a backend session/profile endpoint. It must not decide authorization from a locally selected role.

For local UI work, provide a role-picker demo login with no password and no real authentication. The selected persona is stored in `sessionStorage`, cleared on logout, and is only a visual preview. It does not grant API access or simulate a secure identity. The mock API remains a separate local process.

## Human dashboard roles

Use capability-based authorization behind these four user-facing personas. A person may hold more than one role in production; the mock login selects one persona at a time. The backend must authorize every protected operation regardless of what the UI displays.

| Capability | Platform admin | Operator | Engineer | Viewer |
| --- | --- | --- | --- | --- |
| Read overview | Yes | Yes | Yes | Yes |
| Read incident summary and timeline | Yes | Yes | Yes | Yes |
| Read diagnostic evidence | Yes, subject to data access | Yes, subject to data access | Yes, subject to data access | Summary only by default |
| Triage/acknowledge/assign incidents | No by default | Yes | Yes | No |
| Review investigation and recommendations | Yes | Yes | Yes | Read-only summary |
| Submit approve/reject decision | No by default | No by default | Only with explicit `recommendation:decide` capability and policy approval |
| Manage applications/integrations | Yes | Yes, within assigned scope | No by default | No |
| Manage global policy/access/users | Yes, audited | No | No | No |
| Read detailed audit history | Yes | Yes, scoped | Yes, incident-scoped | No by default |
| Submit investigation feedback | Yes | Yes | Yes | Optional; product decision |

Recommended capability keys:

```text
overview:read
incidents:read
incidents:triage
evidence:read-summary
evidence:read-sensitive
investigations:read
recommendations:read
recommendation:decide
applications:read
applications:configure
integrations:read
integrations:configure
policies:configure
users:manage
audit:read
feedback:submit
```

Use `recommendation:decide` as a separate grant, not an automatic consequence of being a platform administrator or operator. Production access should also be scoped by environment/application and constrained by backend policy. Hiding or disabling a UI control is never the authorization boundary.

### Non-human consumers

External AI agents and API consumers are not dashboard login roles. Give them separate service identities and narrowly scoped API/MCP permissions, with auditable credentials managed by the backend. Do not provide an “AI agent” or “API consumer” option on the human login screen.

## Incident lifecycle

The incident status describes the operational incident. It is separate from investigation progress, recommendation decisions, and action execution.

| Status | Meaning in the UI | Recommended next transitions |
| --- | --- | --- |
| `OPEN` | Detected and waiting for triage | `ACKNOWLEDGED`, `INVESTIGATING`, `CLOSED` (false positive, with reason) |
| `ACKNOWLEDGED` | A human has taken ownership | `INVESTIGATING`, `CLOSED` (with reason) |
| `INVESTIGATING` | Evidence is being collected/reviewed | `AWAITING_APPROVAL`, `RESOLVED`, `INVESTIGATION_FAILED` |
| `AWAITING_APPROVAL` | A recommendation requires human decision | `ACTION_PENDING` after approval and policy checks; return to `INVESTIGATING` after rejection or withdrawal |
| `ACTION_PENDING` | Approved action is queued; it has not started | `ACTION_RUNNING`, `ACTION_FAILED` |
| `ACTION_RUNNING` | Backend executor is carrying out the action | `RESOLVED`, `ACTION_FAILED` |
| `ACTION_FAILED` | The attempted action failed | `INVESTIGATING`, `CLOSED` (with reason) |
| `INVESTIGATION_FAILED` | Investigation could not complete | `INVESTIGATING` on retry, `CLOSED` (with reason) |
| `RESOLVED` | Recovery was observed/confirmed | `CLOSED`, `INVESTIGATING` if the issue returns |
| `CLOSED` | Incident is administratively closed | Terminal by default; privileged reopen creates an audited transition to `OPEN` |

Proposed primary flow:

```text
OPEN -> ACKNOWLEDGED -> INVESTIGATING -> AWAITING_APPROVAL
     -> ACTION_PENDING -> ACTION_RUNNING -> RESOLVED -> CLOSED
```

Side paths (rejection, false positive, errors, and retry) are shown in the transition table. The backend should return the current status and allowed actions; the frontend displays them and never advances a status optimistically as if the server had confirmed it.

## Investigation state

Investigation progress is an independent state machine:

| State | Meaning |
| --- | --- |
| `QUEUED` | Investigation is waiting to start |
| `RUNNING` | Backend is collecting/analyzing evidence |
| `COMPLETED` | A report is available for review |
| `FAILED` | Investigation could not complete; show available partial results and retry status if supplied |
| `CANCELLED` | Investigation was cancelled by an authorized backend operation |

Recommended transitions: `QUEUED -> RUNNING -> COMPLETED | FAILED | CANCELLED`; a retry starts a new attempt and should retain prior attempt/audit context.

## Example mock incident detail

The current detail fixture intentionally represents a case awaiting human review. It exercises separation of the incident lifecycle, completed investigation, evidence freshness, recommendation decision, and action execution:

```json
{
  "status": "AWAITING_APPROVAL",
  "investigation": { "status": "COMPLETED" },
  "recommendation": {
    "status": "AWAITING_APPROVAL",
    "executionStatus": "NOT_STARTED"
  },
  "allowedActions": ["APPROVE_RECOMMENDATION", "REJECT_RECOMMENDATION"],
  "evidence": [{ "freshness": "FRESH" }, { "freshness": "STALE" }]
}
```

The complete payload is in [`incident-detail.json`](./mock-api/fixtures/incident-detail.json). `allowedActions` is an API-provided, current-context hint; the backend must re-authorize the decision when it is submitted.

## Recommendation decision and execution states

Do not overload one `status` value to imply both human approval and action execution. Keep decision status and execution status separate.

### Recommendation decision status

| Status | Meaning |
| --- | --- |
| `PROPOSED` | Recommendation exists but is not yet presented for approval |
| `AWAITING_APPROVAL` | Authorized human decision is required |
| `APPROVED` | Human approved and backend policy checks passed; execution may still be pending |
| `REJECTED` | Human rejected; no execution should occur for this recommendation |
| `EXPIRED` | Approval window elapsed before a decision |
| `WITHDRAWN` | Backend withdrew the recommendation, for example because evidence or state changed |

Transitions: `PROPOSED -> AWAITING_APPROVAL | WITHDRAWN`; `AWAITING_APPROVAL -> APPROVED | REJECTED | EXPIRED | WITHDRAWN`. A rejected/expired/withdrawn recommendation is not reused; a new recommendation gets a new identifier.

### Action execution status

| Status | Meaning |
| --- | --- |
| `NOT_STARTED` | No execution has been queued |
| `QUEUED` | Backend accepted execution and placed it in a queue |
| `RUNNING` | Action is executing |
| `SUCCEEDED` | Executor reports success; recovery still needs the platform's agreed verification signal |
| `FAILED` | Execution failed; expose result and safe next step |
| `CANCELLED` | Execution was cancelled before completion |

Transitions: `NOT_STARTED -> QUEUED -> RUNNING -> SUCCEEDED | FAILED | CANCELLED`; queued work may go directly to `CANCELLED`. A retry should create a distinct execution attempt. `APPROVED` never means `RUNNING` or `SUCCEEDED` by itself.

Decision record should include decision (`APPROVE`/`REJECT`), actor identity, timestamp, optional reason, recommendation ID, and processing/result references. Require a reason for rejection; require a reason for approval when the backend policy says so. The API's validation response is authoritative.

## Evidence and data freshness

| Freshness | UI behavior |
| --- | --- |
| `FRESH` | Show normally with source and observed time. |
| `STALE` | Keep visible with a persistent stale label and last observed time; don't present it as current. |
| `UNAVAILABLE` | Show source and retrieval failure/unavailability; don't substitute zero or empty evidence. |

Every evidence item should include source, observed time, and time range where relevant. The backend decides whether the current actor may see the full payload or only a redacted summary.

## Mock login persona mapping

The local role picker should expose exactly four human personas: **Platform admin**, **Operator**, **Engineer**, and **Viewer**. The mock Engineer profile includes `recommendation:decide` so the approval UX can be previewed. This is a fixture-only grant, not a production default. The UI must show a visible “Mock session” indicator and a logout control.

## Production sign-off

This recommendation and the mock role/state data are sufficient for the local POC. Product/backend/security owners still need to approve the role/capability mapping, exact enum values/transitions, reason requirements, evidence redaction, authentication/session API, and environment scoping before the mock contract is treated as a production platform contract.
