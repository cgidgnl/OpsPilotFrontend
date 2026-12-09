# Frontend scope and product areas

## Product goal

Give engineers and platform operators a clear way to monitor applications, triage incidents, inspect evidence, review recommendations, and record human decisions. The interface should make the source and freshness of evidence visible and keep consequential actions explicit.

## Users represented in the design

- **Engineers:** review incidents and evidence, then approve or reject recommended actions when authorized.
- **Platform operators:** monitor application and integration health and maintain frontend-accessible configuration.
- **Viewers:** inspect operational status and investigation output without changing configuration or approving actions.
- **External AI agents:** interact through backend-provided interfaces such as MCP; they are not browser users of the MCP server.

The final role names and permissions must be agreed with the product and backend teams.

## Navigation proposal

| Area | Primary user need | Candidate route |
| --- | --- | --- |
| Overview | See platform health, open incidents, and recent changes | `/overview` |
| Incidents | Find and prioritize incidents | `/incidents` |
| Incident detail | Understand evidence, investigation, and decisions | `/incidents/:incidentId` |
| Applications | Browse and manage monitored applications plus per-application environment endpoint, incident, source, runbook, and notification settings | `/applications` |
| Application detail | Review health, metric incident conditions, and related incidents | `/applications/:applicationId` |
| Integrations | Check deployment, log, metrics, and tracing sources | `/integrations` |
| Settings | Review thresholds, policies, and user preferences | `/settings` |

Route names are a starting proposal, not a backend API specification.

## Frontend responsibilities

- Present operational summaries, incidents, applications, integrations, and investigation results.
- Let users filter, sort, navigate, and inspect the available data.
- Collect configuration and approval input with clear validation and confirmation states.
- Reflect permissions and backend action results in the UI.
- Identify evidence source, timestamp, and freshness wherever those are provided.
- Provide accessible, responsive layouts and useful loading, empty, stale, partial-data, and error states.

## Explicit frontend boundaries

The frontend does not collect telemetry from applications, parse logs, calculate anomaly scores, deduplicate incidents, correlate deployments, run the AI investigation, decide policy, persist the audit record, or execute rollback/remediation. It requests and displays backend results and submits user intent through authorized application API operations. The backend remains authoritative for permissions, policy, and action execution.

## Suggested information hierarchy

1. **Is the platform and its data available?** Overview and integration health.
2. **What needs attention?** Incident queue with severity, age, application, and state.
3. **Why did this happen?** Incident timeline and evidence grouped by source.
4. **What can I do?** Recommendation, rationale, risk, policy checks, and required approval.
5. **What happened after the decision?** Action result, audit timeline, and feedback state.
