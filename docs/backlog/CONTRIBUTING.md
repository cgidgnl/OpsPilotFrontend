# Contributing backlog work

Use the repository's root [CONTRIBUTING.md](../../CONTRIBUTING.md) for branching, issue linking, PR review, CI, hooks, and merging. This file adds guidance specific to turning these backlog briefs into reviewed GitHub work items.

## Before implementation

1. Create a GitHub Issue from the relevant backlog brief; copy its user outcome, scope, acceptance criteria, dependency, and open decisions.
2. Add the Issue to the team's Kanban project. Put it in `Ready` only after a product owner has accepted scope and required backend/API owners have confirmed the dependency.
3. Replace the local `FE-###` identifier in any linked PR/docs with the actual GitHub Issue number where useful. The local ID is not a GitHub issue number.
4. Split work when frontend and backend changes have different owners or release dependencies. Link the frontend issue to the backend contract/service issue.
5. Keep unresolved design/API questions as explicit acceptance blockers; don't silently invent states or endpoints.

## During implementation

- Follow the item-specific contribution checklist and keep changes limited to its outcome.
- Update Angular contract types, API client, mock fixtures, OpenAPI, docs, and UI together when the accepted contract changes.
- Cover permission, loading, empty, partial, stale, validation, failure, and responsive states that apply.
- For Angular changes, run `npm test -- --watch=false` and `npm run build`; CI runs both on PRs. For docs-only changes, run `git diff --check`.
- Include evidence in the PR description and close the GitHub Issue only when all acceptance criteria and dependencies are complete.
