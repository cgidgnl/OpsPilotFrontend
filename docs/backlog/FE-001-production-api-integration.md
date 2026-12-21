# FE-001 — Frontend and backend production integration

**Priority:** P0 · **Status:** Proposed · **Area:** Frontend platform integration

## Description

Replace the local mock as the only exercised backend with a configurable production integration while preserving mock-backed local development. The Angular app already reads its API base from environment configuration and uses typed `PlatformApi` methods, but the service proposal does not confirm all UI endpoints, authentication, error details, or the dashboard summary contract. Align the browser contract with the deployed Registry and Incident APIs before enabling live traffic.

## User outcome

As an operator, I can use the same frontend against the approved platform API in a deployed environment and receive authoritative data and errors.

## Scope and acceptance criteria

- [ ] Backend publishes an OpenAPI contract and confirms API origin/prefix, CORS, session/cookie or token handling, CSRF requirements, and supported browser clients.
- [ ] Typed API services match confirmed request/response schemas and encode path/query values correctly.
- [ ] Development configuration remains mock-backed; production configuration uses the agreed API origin without embedding credentials or secrets.
- [ ] API errors map to consistent UI states, including validation, unauthorized/forbidden, not found, conflict, unavailable, and retryable failures.
- [ ] Writes refresh authoritative reads and do not claim success until the API confirms it.
- [ ] Contract tests or representative fixtures cover successful, empty, partial, validation, forbidden, conflict, and service-error responses.
- [ ] Production build and mock-backed local workflow both remain usable.

## Dependencies and decisions

Backend OpenAPI, deployment origin, authentication/session profile, error envelope, CORS/CSRF policy, and dashboard summary route. The proposal lists the Registry and incident endpoints, but not every overview/support endpoint used by the current UI.

## Contribution guide

1. Link the GitHub Issue to the backend API/auth contract issues before coding.
2. Update `src/app/data-access/` contracts and clients; keep configuration in `src/environments/` and never put secret material in browser config.
3. Keep the local mock and fixtures compatible with the approved response shapes.
4. Add/update API client tests for every changed request, role header/session behavior, and error mapping.
5. Run `npm test -- --watch=false` and `npm run build`; document required reverse-proxy/API deployment settings in the PR.
6. Follow the shared [CONTRIBUTING guide](../../CONTRIBUTING.md) for branch, PR, review, and merge steps.
