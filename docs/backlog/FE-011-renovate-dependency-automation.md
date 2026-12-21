# FE-011 — Renovate dependency update automation

**Priority:** P1 · **Status:** Proposed · **Area:** Repository maintenance and supply-chain hygiene

## Description

Integrate Renovate with the OpsPilot frontend repository to identify outdated npm dependencies and create reviewable, traceable update pull requests. Configure Renovate to respect the repository's lockfile, CI checks, branch protections, and contribution workflow. Dependency updates should be visible and easy to review, while potentially breaking upgrades remain under maintainer control.

Choose the operating model with repository maintainers: the Renovate GitHub App or a self-hosted Renovate workflow. Prefer the managed app if it is approved for the organization; use a workflow only if repository policy requires self-hosting. Do not enable automatic merging until the team has agreed on risk levels and required checks.

## User outcome

As a maintainer, I can see dependency updates as focused pull requests, understand their release type and risk, and rely on the same CI and review protections used for regular contributions.

## Scope and acceptance criteria

- [ ] Repository and organization owners approve the Renovate operating model and required app/workflow permissions.
- [ ] Renovate is configured for the repository's npm manifests and lockfile, with a documented schedule and reasonable PR concurrency limits.
- [ ] Updates are grouped in a deliberate way (for example, patch/minor updates separately from major updates) so reviews remain manageable and failures can be isolated.
- [ ] Renovate pull requests use a recognizable title/branch convention and identify the updated packages and version changes.
- [ ] Dependency PRs run the repository's `Frontend CI` workflow and cannot bypass the `main` branch review and status-check rules.
- [ ] Automatic merging is off by default; any later auto-merge policy is restricted to explicitly approved update classes and successful required checks.
- [ ] Renovate does not expose secrets, gain unnecessary write permissions, or create changes outside dependency management without maintainer approval.
- [ ] Setup, configuration ownership, troubleshooting, and pausing Renovate are documented for maintainers.

## Dependencies and decisions

Repository/org approval for the Renovate app or workflow, available GitHub Actions permissions, dependency update policy, preferred maintenance window, package grouping strategy, and whether Renovate should include GitHub Actions and Docker dependencies in addition to npm. Confirm that required checks are active before enabling any merge automation.

## Contribution guide

1. Link the GitHub Issue to the repository-maintenance decision and confirm the Renovate deployment model with a repository admin.
2. Check existing GitHub Actions, repository rulesets, Dependabot configuration, and package scripts before adding a second automation path; document which tool owns each dependency ecosystem.
3. Add the smallest supported Renovate configuration for the chosen model. Keep tokens and credentials in GitHub-managed secrets or app permissions; never commit them to the repository.
4. Start with pull-request creation only. Do not add auto-merge, broad write permissions, or schedule changes beyond the accepted scope.
5. Validate configuration using Renovate's supported validation or preview method, then verify a sample dependency PR runs `Frontend CI` and remains subject to required review/status checks.
6. Update the maintainer documentation with how to review, close, pause, and troubleshoot Renovate PRs; include any permission or organization-admin setup that cannot be represented in repository files.
7. Follow the shared [CONTRIBUTING guide](../../CONTRIBUTING.md) for branch, PR, review, and merge steps.
