# FE-012 — Application registration contract and form

**Priority:** P0 · **Status:** Proposed · **Area:** Registry

## Description

Revise application registration to submit the application-level `ApplicationRequest` payload below. Registration should contain the application fields and application-level thresholds only. Remove the environment configuration section and its environment-scoped anomaly, data-source, and notification editors. Remove the dry-run/validate-configuration action and call; submit the registration once and display the Registry's authoritative result.

The request contract provided for this item is:

| Field | Validation / behavior |
| --- | --- |
| `name` | Required, non-blank, maximum 100 characters |
| `description` | Optional, maximum 500 characters |
| `ownerTeam` | Optional, maximum 100 characters |
| `gitUrl` | Optional, maximum 500 characters; HTTPS or SSH repository URL |
| `criticality` | `LOW`, `MEDIUM`, `HIGH`, or `CRITICAL`; confirm whether omission is allowed because the supplied constraint has no `@NotNull` |
| `enabled` | Optional Boolean; defaults to `true` |
| `errorThreshold` | Optional positive integer |
| `windowSeconds` | Optional positive integer |

`errorThreshold` and `windowSeconds` are top-level application request fields in the supplied contract. Confirm their ownership and mapping with the backend before implementation because environment-scoped anomaly configuration is being removed from registration. The frontend must not add an `environment`, `sources`, or `notifications` object to this request. The Registry remains authoritative for generated identifiers; the form must not ask the user to enter an ID.

## User outcome

As an operator, I can register an application using the agreed application fields without configuring environments or testing connections before creation.

## Scope and acceptance criteria

- [ ] Registration form exposes the contract fields with the listed length, enum, and positive-number validation.
- [ ] The form submits the agreed application request shape; omitted `enabled` behavior is consistent with the server default of `true`.
- [ ] No environment, environment-scoped anomaly, data-source, or notification section is shown during registration or serialized in the request.
- [ ] No dry-run/validate-configuration control, API call, or “checks” result is shown as part of registration.
- [ ] Successful creation displays the server response and refreshes authoritative application data; the response and generated ID are not fabricated by the frontend.
- [ ] API field errors map back to the relevant inputs; service/network errors preserve entered values and allow retry without accidental duplicate submission.
- [ ] The mock API and fixtures use the same request/response contract as the production client.
- [ ] The backend confirms response schema, endpoint, criticality optionality, default application of `enabled`, and ownership of `errorThreshold`/`windowSeconds`.

## Dependencies and decisions

Registry OpenAPI endpoint and response schema; whether `criticality` may be omitted; whether server-side `enabled=true` default is applied when omitted; and whether `errorThreshold`/`windowSeconds` are application-level settings despite removing environment-scoped anomaly configuration. Registration no longer performs source checks or a dry run.

## Contribution guide

1. Link the GitHub Issue to the Registry API contract and resolve all decisions above before implementation.
2. Update the typed request/response contract, API client, mock server, fixtures, and registration form together. Do not send legacy environment or notification properties.
3. Use server validation as the source of truth while providing accessible client-side feedback for length, enum, and positive-number constraints.
4. Cover success, field validation errors, server failure, retry, and duplicate-submit prevention in the mock-backed tests.
5. Check keyboard navigation, focus/error announcements, mobile layout, and light/dark mode; run the repository test and build commands.
6. Follow the shared [CONTRIBUTING guide](../../CONTRIBUTING.md).
