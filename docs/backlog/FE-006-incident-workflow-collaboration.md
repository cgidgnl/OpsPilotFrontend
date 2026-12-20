# FE-006 — Incident workflow, ownership, comments, and status

**Priority:** P1 · **Status:** Proposed · **Area:** Incident detail and collaboration

## Description

Extend the incident detail page from read/review into an operational collaboration workflow. Today it displays incident status and processing stage, investigation/evidence, a decision with a required comment, and audit entries. The service proposal defines incident status as `OPEN`/`CLOSED` and has a processing stage; it does not define assignment, general comments, or status mutation endpoints. Add these controls only after product/backend define allowed transitions and permissions.

## User outcome

As an incident responder, I can see who owns an incident, coordinate through attributed notes, and perform only valid status transitions with an auditable reason.

## Scope and acceptance criteria

- [ ] Incident contract identifies current owner/team, status, stage, allowed actions, and relevant timestamps where applicable.
- [ ] Authorized users can assign/claim/reassign incidents through an explicit API operation.
- [ ] Authorized users can add timestamped, attributed incident comments separately from decision comments.
- [ ] Status changes use backend-defined transitions; close requires the agreed reason/confirmation, and reopening exists only if backend supports it.
- [ ] Every assignment, comment, and transition appears in a chronological activity/audit view.
- [ ] Pending, conflict, validation, forbidden, and success states use authoritative server responses.
- [ ] UI never treats `stage` as `status` or implies that a recommendation executed.

## Dependencies and decisions

Backend endpoints and schema for assignment/comments/status transitions, allowed-action rules, actor identity, comment retention/edit policy, and whether `NEEDS_MORE_INFO` changes stage/status. Proposal only defines the status/stage values, not these mutations.

## Contribution guide

1. Split backend contract work from UI work if separate teams own the endpoints; link both issues.
2. Extend incident contracts/API client only after endpoint and authorization decisions are accepted.
3. Implement owner/actions/activity panels in `incident-detail`; preserve current investigation and decision flow.
4. Add tests for transition gating, reassignment, comment validation, concurrency/conflict, and role denial.
5. Test keyboard interaction, confirmation focus, long comments, and audit chronology; run tests/build.
6. Follow the shared [CONTRIBUTING guide](../../CONTRIBUTING.md).
