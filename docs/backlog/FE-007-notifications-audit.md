# FE-007 — Notification visibility and delivery workflow

**Priority:** P1 · **Status:** Proposed · **Area:** Notification and Approval

## Description

Make notifications understandable and traceable from incident review. The Registry lets users configure email/Teams targets, and incident audit can display a notification event. The proposal's Notification and Approval module sends summaries to registered channels and records outcomes, but it does not define a browser endpoint for manually sending or retrying a notification. Start with delivery status and recipient visibility; add user-triggered actions only if the backend contract supports them.

## User outcome

As an operator or engineer, I can tell who was notified, through which channel, when delivery succeeded or failed, and whether any action is available to retry.

## Scope and acceptance criteria

- [ ] Notification audit entries expose event time, channel, target (appropriately masked), delivery state, and failure detail when allowed.
- [ ] Incident detail presents notification activity alongside other incident events.
- [ ] Registered channel configuration is distinguishable from notifications actually sent.
- [ ] Manual notify/retry controls are shown only with an agreed endpoint, capability, duplicate-delivery semantics, and rate limits.
- [ ] Failures and partial delivery do not appear as successful notification completion.
- [ ] Notification history obeys backend authorization and privacy rules.

## Dependencies and decisions

Notification service API/event schema, trigger conditions, retries/idempotency, target masking, authorization for manual sends, and whether current audit endpoint includes delivery failures.

## Contribution guide

1. Confirm whether notifications are event-triggered only or user-triggered; don't invent a send endpoint.
2. Align audit/notification types in incident contracts and fixtures.
3. Build status and failure presentation before adding a retry/send form.
4. Add tests for sent/failed/partial/empty history and permission-limited targets.
5. Verify sensitive recipients are masked and that retry cannot accidentally duplicate delivery; run tests/build.
6. Follow the shared [CONTRIBUTING guide](../../CONTRIBUTING.md).
