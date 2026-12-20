# FE-010 — Incident processing stages and freshness updates

**Priority:** P1 · **Status:** Proposed · **Area:** Event Intake and Anomaly Detection

## Description

Help responders understand the lifecycle from event intake to review and know whether incident information is current. The proposal describes Spring Boot Admin event intake, anomaly confirmation/clearing, evidence collection after confirmation, and stages such as `DETECTED`, `COLLECTING`, `INDEXING`, `INVESTIGATING`, `AWAITING_REVIEW`, and `DECIDED`. The current incident detail displays a stage badge but does not show a stage timeline or a confirmed live-update transport.

## User outcome

As an on-call engineer, I can see where an incident is in processing, when its information last changed, and whether a source or investigation is delayed.

## Scope and acceptance criteria

- [ ] Stage order, transition timestamps, retries, and failure outcomes come from the backend contract.
- [ ] Incident detail presents stage history/progress separately from `OPEN`/`CLOSED` incident status.
- [ ] Last-updated/freshness indicators distinguish current, stale, and unavailable data using agreed thresholds.
- [ ] The update mechanism (polling, server-sent events, or WebSockets) is selected with reconnect/replay behavior defined.
- [ ] Partial source collection failures and investigation delays remain visible without hiding the incident.
- [ ] The optional Azure DevOps failure webhook behavior is documented; browser does not call internal event intake endpoints.

## Dependencies and decisions

Event Intake/Anomaly Detection event contract, stage transition timestamps, acceptable SBA polling/detection delay (proposal mentions five minutes), update transport, stale threshold, and Azure DevOps webhook decision.

## Contribution guide

1. Confirm event/stage/update contracts and polling latency expectations with backend/product.
2. Add typed read models and mock fixtures for each stage and failure/freshness state.
3. Implement a timeline/progress view without exposing internal Spring events as browser APIs.
4. Add tests for each stage, stale state, reconnect/refetch behavior, and partial failure.
5. Verify announcements for asynchronous updates and avoid disruptive live reordering; run tests/build.
6. Follow the shared [CONTRIBUTING guide](../../CONTRIBUTING.md).
