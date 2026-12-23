# Project collaboration guide

This repository uses GitHub issues and a Kanban project to plan work, short-lived branches to develop it, and pull requests to review and merge it into `main`.

## Work item to merge flow

1. **Create or select a Kanban item.** Every change starts from a GitHub issue with a clear problem, acceptance criteria, priority, and owner. Add the issue to the project board and move it to `Ready` only when the work can start.
2. **Create a branch from current `main`.** Use the issue number in the branch name. Keep the branch focused on one deliverable.
3. **Implement and commit in small steps.** Follow the commit convention below. Keep the issue's board status current; open a draft PR early when feedback will help.
4. **Open a PR linked to the issue and board item.** Complete the PR template, explain the behavior and test evidence, and request a review from another contributor.
5. **Address review and CI feedback.** Resolve every review thread and rerun checks after changes. Re-request review when the changes are ready.
6. **Squash merge into `main`.** Merge only after approval and required CI pass. The squash commit title must follow the conventional commit format.
7. **Close the loop.** Confirm the issue closes, move its Kanban item to `Done`, delete the merged branch, and add the repository's unique descriptive feature/fix tag to the merged commit.

## Kanban and issue linking

- Use one GitHub issue as the source of truth for each feature, fix, documentation task, or maintenance task. If work starts from a Project card, ensure the card is backed by an issue.
- Add issues to the team's GitHub Project. Suggested columns: `Backlog`, `Ready`, `In Progress`, `In Review`, `Done`. Track priority and iteration with Project fields rather than embedding them in issue titles.
- Use the issue number in the branch name, PR title/body, and commit footer where appropriate.
- Add `Closes #123` (or `Fixes #123`) to the PR description so GitHub closes the issue when the PR merges. Paste the Project item link in the PR template if it is not obvious from the issue.
- Do not mark an item `Done` when a PR is merely opened. Move it to `In Review` at PR creation and to `Done` after merge and any requested follow-up.

## Branching

`main` is the integration branch. Do not commit or push directly to it; branch protection is the server-side enforcement, and the optional local pre-push hook blocks pushes targeting `main`.

Start each task from an up-to-date `main`:

```bash
git switch main
git pull --ff-only origin main
git switch -c feat/issue-123-incident-assignment
```

Use these branch prefixes:

| Prefix | Use |
| --- | --- |
| `feat/issue-123-short-description` | User-facing feature |
| `fix/issue-123-short-description` | Defect or regression |
| `docs/issue-123-short-description` | Documentation-only work |
| `test/issue-123-short-description` | Test coverage or test infrastructure |
| `chore/issue-123-short-description` | Tooling, dependencies, or maintenance |

Keep branches short-lived. Rebase or merge `main` into a feature branch when needed, coordinate first if others share the branch, and never force-push `main`. If rewriting a shared feature branch is necessary, use `--force-with-lease` and notify collaborators.

## Commits and tags

Use Conventional Commit headers, written in the imperative and kept concise:

```text
feat(incidents): assign incident to an engineer
fix(applications): show the current open incident count
docs(workflow): document the pull request process
test(incidents): cover decision conflict handling
```

Allowed types: `feat`, `fix`, `docs`, `test`, `refactor`, `perf`, `build`, `ci`, `chore`, and `revert`. A scope is optional and should be lowercase. Reference an issue in the commit body or PR when that helps traceability.

Repository convention: after merge, add a unique descriptive tag to the merged commit for each delivered feature or fix, for example `feat-incident-assignment-20261218` or `fix-sidebar-open-count-20261218`. Tags identify the delivered change; branches are used for work in progress. Do not reuse a tag name.

## Pull requests and review

- Keep one PR focused on one issue. Split unrelated changes into separate issues/PRs.
- Use a draft PR for early feedback; mark it ready only when its acceptance criteria are met.
- Describe user-visible behavior, API/mock contract changes, migration/configuration needs, and known limitations.
- Include screenshots or a short recording for visual changes. Include relevant loading, empty, error, permission, and responsive states.
- For Angular changes, run `npm test -- --watch=false` and `npm run build`. The local pre-commit hook runs these for staged application, mock-server, or build/config changes; CI runs both on every PR.
- Review accessibility for changed UI: keyboard operation, visible focus, labels, status announcements, and readable contrast in light and dark themes.
- Reviewers should check correctness, scope, security/privacy, accessibility, API contract alignment, and test coverage. Resolve conversations before merge.
- Use **Squash and merge** as the standard merge method. Set the squash message to a Conventional Commit header. Delete the feature branch after merge.

## GitHub repository settings

Configure these on GitHub for the `main` branch (local hooks can be bypassed and are not a security boundary):

1. Require pull requests before merging; require at least one approval when another reviewer is available.
2. Require the `Frontend CI / frontend-ci` status check.
3. Require conversation resolution before merging.
4. Require the branch to be up to date before merging if the team wants CI to validate the latest `main` plus the PR.
5. Disable force pushes and branch deletion for `main`; restrict direct pushes to maintainers if appropriate.
6. Allow squash merge and disable merge-commit/rebase options if the team wants a single consistent merge method.

Branch protection is configured in repository settings, not by the files in this repository. GitHub Project board automation and required reviewers are also organization/repository settings and must be configured by a maintainer.

## Dependency update maintenance

Renovate update PRs follow the same review, branch protection, and CI requirements as other contributions. Maintainers should use the [Renovate runbook](docs/maintenance/renovate.md) for dependency PR triage, artifact failures, TypeScript/Angular compatibility, and pausing or resuming the app.

## Local setup

Install the repository-managed Git hooks once per clone:

```bash
npm run hooks:install
```

The hooks are stored in `.githooks/` and set `core.hooksPath` for this repository only. They check staged whitespace, run tests and a production build when application/server/configuration files are staged, validate commit headers, and prevent pushing directly to `main`. CI and GitHub branch protection remain the authoritative shared checks.

Run the app and mock API as described in the [project README](README.md). Frontend/API contracts and mock behavior are documented in [docs/frontend](docs/frontend/README.md).
