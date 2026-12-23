# Renovate maintainer runbook

This guide covers the Mend-hosted Renovate GitHub App installed for OpsPilotFrontend. Renovate configuration is maintained in the repository root [`renovate.json`](../../renovate.json). Changes to the configuration must go through a feature branch and pull request, following the root [contribution guide](../../CONTRIBUTING.md).

## Ownership and scope

- Repository maintainers own `renovate.json`, review generated dependency PRs, and keep the TypeScript constraint aligned with Angular's supported peer dependency range.
- Organization/repository admins manage the Renovate GitHub App installation and its permissions in GitHub settings.
- Renovate currently updates npm dependencies/lockfiles and GitHub Actions used by repository workflows. There are no Dockerfile or Compose manifests in the repo, so Docker updates are outside the current scope.
- Renovate auto-merge is disabled. Renovate PRs must pass the same required checks and reviews as other PRs into `main`.

## Review a dependency PR

1. Read the Renovate summary and identify the package, old/new versions, update type, and any release notes or migration steps.
2. Review **Files changed**. npm updates may change `package-lock.json` without changing `package.json` when the declared version range already allows the newer resolution. Package-manager and workflow updates may touch only `package.json` or a workflow file.
3. Check for Renovate's **Artifact update problem** message. Do not merge while the artifact update is failing; inspect the reported package-manager error and resolve the underlying version or lockfile issue first.
4. Wait for `frontend-ci` to pass. It runs `npm ci`, unit tests, and a production build. Check the active `main` ruleset for the current review and status requirements before merging.
5. Review and merge manually only after the diff, compatibility, release notes, and required checks are acceptable. Keep auto-merge off unless the team explicitly changes that policy.

## Angular and TypeScript compatibility

The current config limits TypeScript to `>=6.0.0 <6.1.0`, matching the peer range declared by the current Angular build package. Do not accept a TypeScript update outside that range just because the package is available. If Angular is upgraded, check Angular's compatibility table and the installed `@angular/build` peer dependencies, update the `allowedVersions` rule in a separate config PR, and require CI to pass before merging.

An `ERESOLVE` error means npm could not resolve the declared dependency tree. Do not work around it with `--force` or `--legacy-peer-deps` for a Renovate PR. Keep the affected PR unmerged, fix the compatibility constraint or version selection, then let Renovate recreate/rebase the update. Close it if there is no compatible version to propose.

## Artifact and CI failures

- For an artifact failure, use the error details in the Renovate PR and its Renovate job log to identify why the package manager could not update the lockfile or other generated files.
- Rebase/retry only after resolving the underlying issue or after the base branch/configuration changes. Retrying an unchanged incompatible update will fail again.
- If `frontend-ci` fails, inspect the failing test/build output. Do not merge based on a green artifact status alone.
- If the update is no longer wanted, close the PR. Renovate will stop reminding about that update unless a maintainer explicitly requests it again.

## Pause and resume Renovate

For a temporary pause that preserves open Renovate PRs, an organization/repository admin can remove OpsPilotFrontend from the Renovate App's selected repository list in **Organization Settings → GitHub Apps → Installed GitHub Apps → Renovate → Configure**. To resume, add the repository back to the app's selection and verify a new Renovate run.

Do not use `"enabled": false` as a temporary pause without intending its cleanup behavior: Renovate documents that a run with this repository-level setting can close open Renovate issues/PRs and delete Renovate branches. [Renovate `enabled` option](https://docs.renovatebot.com/configuration-options/#enabled)

## App permissions and secrets

Repository/org admins should periodically review the installed App's repository selection and permissions. Keep it scoped to the repositories it needs. Renovate requires write access to create branches and pull requests; GitHub Actions dependency updates also need workflow write permission. Do not place tokens or other secrets in `renovate.json` or PR descriptions. [Renovate security and permissions](https://docs.renovatebot.com/security-and-permissions/)

Record the reviewer, date, and any permission change in the Renovate backlog issue or repository maintenance notes. If permissions change, verify that Renovate can still create an update branch and PR and that CI/review rules remain enforced.

## Schedule and concurrency policy

The repository config schedules regular Renovate updates for Monday from 00:00 through 05:59 in `Europe/Amsterdam`, with at most five concurrent PRs. Automatic merging is explicitly disabled. Revisit this policy with maintainers if the queue becomes difficult to review or updates are delayed.

Vulnerability-fix PRs may be processed outside the normal schedule and regular PR limit. Review security updates promptly and do not rely on the weekly window for urgent fixes. [Renovate scheduling](https://docs.renovatebot.com/configuration-options/#schedule) · [PR concurrency limit](https://docs.renovatebot.com/configuration-options/#prconcurrentlimit)
