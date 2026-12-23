# FE-011 — Renovate dependency update automation

**Priority:** P1 · **Status:** In progress · **Area:** Repository maintenance and supply-chain hygiene

Core Renovate integration is active and dependency PRs have been merged. App permissions have been reviewed, the maintainer runbook is included, and this branch configures the update schedule and concurrent PR limit. Keep FE-011 in progress until the configuration is merged and a later Renovate run confirms it.

## Description

Integrate Renovate with the OpsPilot frontend repository to identify outdated npm dependencies and create reviewable, traceable update pull requests. Configure Renovate to respect the repository's lockfile, CI checks, branch protections, and contribution workflow. Dependency updates should be visible and easy to review, while potentially breaking upgrades remain under maintainer control.

Choose the operating model with repository maintainers: the Renovate GitHub App or a self-hosted Renovate workflow. Prefer the managed app if it is approved for the organization; use a workflow only if repository policy requires self-hosting. Do not enable automatic merging until the team has agreed on risk levels and required checks.

## User outcome

As a maintainer, I can see dependency updates as focused pull requests, understand their release type and risk, and rely on the same CI and review protections used for regular contributions.

## Scope and acceptance criteria

- [x] The Mend-hosted Renovate GitHub App is operating on this repository; generated dependency PRs confirm the integration is active.
- [x] Repository/organization owner reviewed the App's permissions and confirmed the current scope is acceptable.
- [x] Renovate detects npm manifests, `package-lock.json`, and GitHub Actions workflow dependencies.
- [x] Renovate's schedule and concurrent PR limit are explicitly agreed, configured, and documented.
- [x] Updates are grouped where appropriate (including Angular framework packages) and unrelated dependencies are presented in focused PRs.
- [x] Renovate pull requests use recognizable titles/branches and describe the package/version changes.
- [x] Dependency PRs run `Frontend CI`; the active `main` rules require the `frontend-ci` check and reviews.
- [x] Auto-merge is disabled; dependency PRs require review and successful checks.
- [x] No secrets are stored in Renovate configuration; App permissions were reviewed, update scope is limited to dependency files/workflows, and PR review/CI protections remain enforced.
- [x] Setup, configuration ownership, troubleshooting, and pausing Renovate are documented in the [maintainer runbook](../maintenance/renovate.md).

## Verification notes (2026-12-23)

- [Renovate configuration](../../renovate.json) is on `main` from [PR #24](https://github.com/cgidgnl/OpsPilotFrontend/pull/24). It extends `config:recommended` and limits TypeScript to `>=6.0.0 <6.1.0`, matching Angular 22's peer dependency range.
- [PR #14](https://github.com/cgidgnl/OpsPilotFrontend/pull/14), [#15](https://github.com/cgidgnl/OpsPilotFrontend/pull/15), [#16](https://github.com/cgidgnl/OpsPilotFrontend/pull/16), [#17](https://github.com/cgidgnl/OpsPilotFrontend/pull/17), [#18](https://github.com/cgidgnl/OpsPilotFrontend/pull/18), [#19](https://github.com/cgidgnl/OpsPilotFrontend/pull/19), [#20](https://github.com/cgidgnl/OpsPilotFrontend/pull/20), and [#21](https://github.com/cgidgnl/OpsPilotFrontend/pull/21) merged with successful `frontend-ci` checks.
- [PR #22](https://github.com/cgidgnl/OpsPilotFrontend/pull/22) was auto-closed without merging after its TypeScript 7 update failed dependency resolution; [PR #23](https://github.com/cgidgnl/OpsPilotFrontend/pull/23) was closed without merging because the npm 12 major update competed with the npm 11 update.
- The active `main` rules require `frontend-ci`, strict up-to-date status checks, and two approvals. The Renovate PRs remained subject to review; no auto-merge was enabled.
- Repository owner reviewed the Renovate App permissions and confirmed they look appropriate (2026-12-23).
- This branch configures regular updates for Monday 00:00–05:59 Europe/Amsterdam, limits regular concurrent PRs to five, and keeps auto-merge off. Verify behavior after merge.

## Dependencies and decisions

Resolved: the Mend-hosted Renovate GitHub App is active, its permissions have been reviewed by the repository owner, npm and GitHub Actions updates are being proposed, TypeScript is restricted to Angular's supported range, the regular update schedule/concurrent PR limit are configured, and `frontend-ci` plus review requirements are active on `main`. Docker update support is out of current scope because the repository has no Dockerfile or Compose manifest. Verify the schedule and PR limit after this config merges.

## Contribution guide

1. Link the GitHub Issue to the repository-maintenance decision and confirm the Renovate deployment model with a repository admin.
2. Check existing GitHub Actions, repository rulesets, Dependabot configuration, and package scripts before adding a second automation path; document which tool owns each dependency ecosystem.
3. Add the smallest supported Renovate configuration for the chosen model. Keep tokens and credentials in GitHub-managed secrets or app permissions; never commit them to the repository.
4. Start with pull-request creation only. Do not add auto-merge, broad write permissions, or schedule changes beyond the accepted scope.
5. Validate configuration using Renovate's supported validation or preview method, then verify a sample dependency PR runs `Frontend CI` and remains subject to required review/status checks.
6. Update the maintainer documentation with how to review, close, pause, and troubleshoot Renovate PRs; include any permission or organization-admin setup that cannot be represented in repository files.
7. Follow the shared [CONTRIBUTING guide](../../CONTRIBUTING.md) for branch, PR, review, and merge steps.
