# FE-005 — User roles, permissions, and backend expectations

**Priority:** P0 · **Status:** Proposed · **Area:** Identity and authorization

## Description

Replace the local role-picker preview with the agreed production identity and authorization integration. The current personas and permissions are frontend fixtures; route guards and hidden controls are not security controls. The service proposal leaves frontend auth unresolved and requires human-controlled actions. Define the backend identity profile, capabilities, application/environment scope, evidence access, and decision authorization before enabling protected production screens.

## User outcome

As a signed-in user, I see and can request only the actions my backend-granted permissions allow, while the platform independently enforces every request.

## Scope and acceptance criteria

- [ ] Product/security/backend approve human roles or capability model and application/environment scope.
- [ ] Backend provides authenticated session/profile information and a supported sign-out/session-expiry flow.
- [ ] Angular derives UI affordances from server-provided capabilities, not a local role selection.
- [ ] Backend enforces every protected read/write, including registration, sensitive evidence, decisions, audit, and configuration.
- [ ] Unauthorized, forbidden, expired-session, and insufficient-scope states are handled without exposing restricted data.
- [ ] Machine clients/MCP identities remain separate from human dashboard users.
- [ ] Local preview login is clearly limited to development and cannot silently act as production auth.

## Dependencies and decisions

Identity provider/OIDC or backend session approach, capability endpoint, token/cookie and CSRF/CORS policy, role mapping, environment scope, evidence redaction, and audit actor source.

## Contribution guide

1. Obtain written auth/capability/API decisions before changing the local preview into production sign-in.
2. Implement the supported session integration in core auth/data-access; keep backend authorization authoritative.
3. Add route, component, service, session-expiry, forbidden, and scope tests for each protected capability.
4. Review data clearing on logout/role change and ensure sensitive evidence is not persisted to local/session storage.
5. Run `npm test -- --watch=false` and `npm run build`; document environment configuration without secrets.
6. Follow the shared [CONTRIBUTING guide](../../CONTRIBUTING.md).
