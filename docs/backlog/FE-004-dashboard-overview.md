# FE-004 — Dashboard overview improvements

**Priority:** P1 · **Status:** Proposed · **Area:** Overview

## Description

Make the overview a reliable operational summary with clear data freshness and partial-source behavior. The current page reads dashboard summary, applications, and recent incidents through `PlatformApi`; the production environment points to `/api`. The service proposal includes `GET /api/applications` and `GET /api/incidents` but does not define the current `GET /api/dashboard/summary` read model. Confirm that endpoint and ensure counts, source health, deployments, and timestamps have authoritative definitions.

## User outcome

As an on-call engineer, I can see what needs attention, whether the data is current, and where to go next.

## Scope and acceptance criteria

- [ ] Backend defines the overview summary endpoint, count semantics, time window, and update timestamp.
- [ ] Overview cards reconcile with incident/application lists for the same scope and time.
- [ ] Source health distinguishes healthy, degraded, unavailable, delayed, and unknown when supplied by the backend.
- [ ] Partial responses identify missing sources rather than looking like zero activity.
- [ ] Snapshot timestamp, timezone, stale state, retry, and unavailable state are understandable.
- [ ] Links from counts, deployments, and applications navigate to appropriately filtered detail views where supported.

## Dependencies and decisions

Dashboard read-model endpoint/schema, source-health semantics, freshness thresholds, and whether the endpoint returns partial results or fails as a whole. Decide whether filters by environment/team/time are MVP v-1 or later.

## Contribution guide

1. Agree the summary contract with backend; do not infer totals from a truncated incident page.
2. Update dashboard contract types, API client, mock fixture, and overview UI together.
3. Add tests for count mapping, partial data, empty state, stale timestamp, API failure, and link destinations.
4. Review contrast, visual hierarchy, data labels, and responsive layout with realistic data volumes.
5. Run `npm test -- --watch=false` and `npm run build`.
6. Follow the shared [CONTRIBUTING guide](../../CONTRIBUTING.md).
