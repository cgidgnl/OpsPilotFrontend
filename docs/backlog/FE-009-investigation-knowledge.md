# FE-009 — Evidence-grounded investigation and knowledge UX

**Priority:** P1 · **Status:** Proposed · **Area:** Knowledge/Vector and Investigation

## Description

Improve the investigation panel so responders can trace each likely-cause statement and recommendation to evidence, understand confidence/unknowns, and inspect relevant runbook knowledge. The proposal adds evidence chunking/indexing with pgvector and a Spring AI investigation that returns likely cause, confidence, evidence references, recommended action, and unknowns. The current UI has these report fields, but the report is mocked; runbook URLs are not editable in the current frontend.

## User outcome

As an engineer, I can understand why the system recommends an action, inspect its supporting sources, see uncertainty, and identify what still needs verification.

## Scope and acceptance criteria

- [ ] Each investigation claim/recommendation links to one or more evidence IDs and accessible source references.
- [ ] Confidence, unknowns, generation/completion time, and insufficient-evidence states are explicit.
- [ ] Investigation status distinguishes not started, running, completed, and any backend-approved failure/retry behavior.
- [ ] Runbook context can be surfaced if allowed by the confirmed service contract, without silently reintroducing removed form fields.
- [ ] Model/provider and vector-store details stay server-side; the browser receives only the approved structured response.
- [ ] No UI implies an action was executed when the backend returned only a recommendation and human decision.

## Dependencies and decisions

Investigation response schema, evidence citation guarantees, approved local LLM/embedding model, whether production evidence may be embedded, vector store approval, and runbook configuration ownership.

## Contribution guide

1. Confirm the final report/evidence schema and model/privacy approvals with backend/security.
2. Update incident contracts, evidence components, mock fixtures, and API docs together.
3. Add tests for missing/weak evidence, null confidence, multiple citations, unknowns, and incomplete investigation.
4. Review citation usability, long text, external links, and screen-reader labels.
5. Run tests/build; capture representative evidence-attributed UI in the PR.
6. Follow the shared [CONTRIBUTING guide](../../CONTRIBUTING.md).
