# FE-003 — Incident queue improvements

**Priority:** P1 · **Status:** Proposed · **Area:** Incident triage

## Description

Improve incident discovery and triage without duplicating backend truth. The current queue already requests 20 items per page from the API, supports `OPEN`/`CLOSED` status and application filters, and shows previous/next navigation. Follow-up work should make navigation shareable, clarify ordering and state, and add only fields supported by the incident contract. The service proposal defines `status`, `application`, `page`, and `size`; it does not define severity, assignment, or sort parameters.

## User outcome

As an engineer, I can find the right incident quickly, preserve my place while navigating, and understand the result count and current processing state.

## Scope and acceptance criteria

- [ ] Filters and page are synchronized with the URL and restored on refresh/back navigation.
- [ ] Default ordering and stable tie-break behavior are documented with the backend.
- [ ] Empty results, no matches, unavailable/forbidden responses, and loading states are distinct and actionable.
- [ ] Page bounds, total count, and visible range remain correct when filters change or results update.
- [ ] Sorting, severity, saved views, or assignment filters are added only after the backend supplies those fields/parameters.
- [ ] Keyboard users can operate filters and pagination; current page and result range are announced accessibly.

## Dependencies and decisions

Confirm list response consistency, stable ordering, page numbering, filter semantics, and whether severity/assignment will be added to the server read model. See the [API contract](../frontend/api-and-state.md).

## Contribution guide

1. Reuse the current `IncidentQuery` contract and identify any backend additions before extending filters.
2. Update `incident-list.ts` and its template with URL state and accessible pagination feedback.
3. Extend component/API tests for filter restoration, browser navigation, empty pages, total changes, and query parameter encoding.
4. Verify large/small result sets and responsive table behavior against mock fixtures.
5. Run `npm test -- --watch=false` and `npm run build`.
6. Follow the shared [CONTRIBUTING guide](../../CONTRIBUTING.md).
