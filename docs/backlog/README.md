# OpsPilot AI MVP v-1 backlog

This is the repository's import-ready backlog for frontend work and the API dependencies needed to deliver it. The items are proposals, not live GitHub Issues or committed delivery dates. Create accepted items as GitHub Issues and add them to the team Kanban project when the team is ready to schedule them.

## Priorities

- **P0 — Production readiness blocker:** needed before replacing the mock with live services or representing the workflow as production-ready.
- **P1 — MVP v-1 workflow:** needed to make the MVP useful and operable with confirmed platform contracts.
- **P2 — Follow-up:** valuable after the core operational workflow and service contracts are stable.

Priorities are recommendations based on the current frontend and the Dec 1, 2026 Service Design Proposal draft. They are not sprint commitments.

## Requested topics

| ID | Backlog item | Priority | Key dependency |
| --- | --- | --- | --- |
| [FE-001](./FE-001-production-api-integration.md) | Frontend and backend production integration | P0 | Published backend API and auth contracts |
| [FE-002](./FE-002-application-registry.md) | Application registration and configuration improvements | P0 | Registry schema and validation behavior |
| [FE-003](./FE-003-incident-queue.md) | Incident queue improvements | P1 | Stable incident list/filter contract |
| [FE-004](./FE-004-dashboard-overview.md) | Dashboard overview improvements | P1 | Dashboard summary/read model |
| [FE-005](./FE-005-roles-permissions.md) | User roles, permissions, and backend expectations | P0 | Identity provider and capability profile |

## Application registry follow-up

These three items split the revised application lifecycle into registration, list/edit, and details so each can be implemented and reviewed separately.

| ID | Backlog item | Priority | Key dependency | GitHub issue |
| --- | --- | --- | --- | --- |
| [FE-012](./FE-012-application-registration-contract.md) | Application registration contract and form | P0 | Registry request/response contract and field validation | [#30](https://github.com/cgidgnl/OpsPilotFrontend/issues/30) |
| [FE-013](./FE-013-application-list-and-edit.md) | Applications table and update-only configuration | P1 | Application list/update APIs and anomaly/source update contracts | [#31](https://github.com/cgidgnl/OpsPilotFrontend/issues/31) |
| [FE-014](./FE-014-application-details.md) | Application details from persisted create/update data | P1 | Application detail/read-after-update contract | [#32](https://github.com/cgidgnl/OpsPilotFrontend/issues/32) |

## Additional items from the service proposal

| ID | Backlog item | Priority | Proposal area |
| --- | --- | --- | --- |
| [FE-006](./FE-006-incident-workflow-collaboration.md) | Incident workflow, ownership, comments, and status | P1 | Incident lifecycle and human review |
| [FE-007](./FE-007-notifications-audit.md) | Notification visibility and delivery workflow | P1 | Notification and Approval module |
| [FE-008](./FE-008-evidence-security.md) | Evidence source health, privacy, and retention | P0 | Evidence Collection and security principles |
| [FE-009](./FE-009-investigation-knowledge.md) | Evidence-grounded investigation and knowledge UX | P1 | Knowledge/Vector and Investigation modules |
| [FE-010](./FE-010-event-freshness.md) | Incident processing stages and freshness updates | P1 | Event Intake and Anomaly Detection |
| [FE-011](./FE-011-renovate-dependency-automation.md) | Renovate dependency update automation | P1 | Repository bot access, CI checks, and dependency policy |

## Suggested delivery order

1. Agree the backend OpenAPI, identity/session, authorization, error envelope, and dashboard read model (FE-001, FE-004, FE-005).
2. Implement the revised application lifecycle: agree the registration contract (FE-012), then list/edit behavior (FE-013), then persisted details (FE-014). FE-002 is superseded by these focused items.
3. Confirm incident list/detail, stage, transition, and update semantics (FE-003, FE-006, FE-010).
4. Approve evidence access, PII masking, source failures, and retention (FE-008); then wire investigation/knowledge views (FE-009).
5. Connect notifications and durable audit events (FE-007).

Do not implement frontend controls that imply a backend capability before its contract and authorization behavior are agreed. Every item has its own **Contribution guide** section. For the shared branch/PR/merge process, follow the root [CONTRIBUTING.md](../../CONTRIBUTING.md) guide and this backlog's [contributor notes](./CONTRIBUTING.md).

## Service proposal assumptions

These items use the Dec 1, 2026 Service Design Proposal draft documented in [service-design-alignment.md](../frontend/service-design-alignment.md). Treat its service status and open questions as draft input, not a production commitment. In particular, its Registry supports multiple environments and runbook URLs while the current frontend is Production-only and omits runbook fields; its incident API does not define assignment, general comments, or user-triggered notification operations; and auth, evidence retention, embeddings, model approval, and event freshness remain open.
