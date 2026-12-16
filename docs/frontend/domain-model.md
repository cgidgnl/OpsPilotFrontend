# Frontend roles and operational states

**Status:** The role personas are local MVP v-1 fixtures. Incident and investigation values below follow the Dec 1, 2026 Service Design Proposal draft where stated; the proposal is not evidence that the backend implements them. See [service design alignment/status](./service-design-alignment.md).

## Human access model

The local role picker exposes Platform admin, Operator, Engineer, and Viewer so UI capabilities can be previewed. This does not authenticate users or authorize API requests. Production should use the organization's identity provider and a backend-provided identity/capability profile. The backend must enforce authorization on every operation.

| Capability | Platform admin | Operator | Engineer | Viewer |
| --- | --- | --- | --- | --- |
| Read overview, applications, incidents | Yes | Yes | Yes | Yes |
| Read detailed evidence | Subject to backend access | Subject to backend access | Subject to backend access | Summary by default |
| Configure applications | Yes | Yes, scoped | No by default | No |
| Submit incident decision | Only if explicitly granted | Only if explicitly granted | If explicitly granted | No |
| Read audit | Yes, authorized scope | Authorized scope | Incident scope | No by default |

External AI agents and API consumers are machine identities, not dashboard login roles. They use backend-provided interfaces such as MCP.

## Incident and investigation dimensions

The proposal separates incident lifecycle from processing progress:

| Field | Values | Meaning |
| --- | --- | --- |
| Incident `status` | `OPEN`, `CLOSED` | Whether the operational incident remains open. |
| Incident `stage` | `DETECTED`, `COLLECTING`, `INDEXING`, `INVESTIGATING`, `AWAITING_REVIEW`, `DECIDED` | Current backend processing/review stage. |
| Investigation `status` | `NOT_STARTED`, `RUNNING`, `COMPLETED` | Progress and availability of the structured investigation. |
| Decision | `ACCEPTED`, `REJECTED`, `NEEDS_MORE_INFO` | Human review outcome recorded for the recommendation. |

The local incident fixture is `OPEN` at `AWAITING_REVIEW` with a completed investigation. Keep these axes distinct in labels, filters, and badges. The proposal does not define a full incident transition API; the frontend should not invent acknowledgement, action execution, resolution, or reopen states.

### Decision behavior

- The decision request includes a decision and comment; the signed-in actor should be resolved by the backend, not trusted from a browser-supplied actor field.
- Accepted/rejected decisions are final in the proposal. A further decision returns `409 CONFLICT`.
- `NEEDS_MORE_INFO` allows further review after additional context is available.
- A decision records human intent. It does not execute rollback or another action; engineers manually perform any recommended operation.
- The MVP v-1 decision fixture/UI uses the proposal values but only the local mock records them in memory.

## Evidence and recommendation

Investigation output includes likely cause, confidence (`LOW`, `MEDIUM`, `HIGH`), evidence references with source and link, recommended action, unknowns, and completion time. Every claim should remain attributable to evidence; when evidence is weak, the backend should communicate uncertainty. The interface should show source and timestamp context when available, preserve unavailable/partial source errors, and avoid presenting the recommendation as an executed action.

The backend proposal requires read-only external connections and PII masking before evidence is stored or passed to AI. UI access/redaction remains subject to backend policy. The frontend must not persist raw sensitive evidence or credentials.

## Registration and monitoring

The service proposal supports one or more environments, per-environment anomaly settings, optional Splunk/GitHub/Azure DevOps source references, knowledge/runbook URLs, notifications, and enabled state. The current frontend MVP v-1 intentionally supports only one Production environment (`name: "prod"`) and omits Runbook URL fields per accepted UI requirements. This is a declared MVP v-1 scope; production API/schema alignment must account for the difference before live integration.

Registration dry-run checks connections without saving. Registration response contains generated application/environment identifiers and per-source check results. Monitoring enabled/paused is independent from incident status. Source check results include `OK` or failure detail; never turn a failed check into a successful-looking empty state.

## Mock fixture reference

The representative detail and investigation responses are [`incident-detail.json`](./mock-api/fixtures/incident-detail.json) and [`incident-investigation.json`](./mock-api/fixtures/incident-investigation.json). Audit examples are in [`incident-audit.json`](./mock-api/fixtures/incident-audit.json). Mock decisions and registry changes persist only in server memory and reset on restart.
