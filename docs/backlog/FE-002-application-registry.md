# FE-002 — Application registration and configuration improvements

**Priority:** P0 · **Status:** Proposed · **Area:** Registry

## Description

Harden the application registry workflow so operators can create, inspect, validate, update, pause/resume, retest, and remove registrations using the Registry service contract. The current UI supports one Production environment (`prod`) and omits runbook URLs, while the service proposal supports one or more environments and application/environment knowledge links. Preserve the accepted MVP v-1 behavior until product owners decide whether to expand it; make the difference explicit in API mapping and validation.

## User outcome

As an authorized operator, I can safely register and maintain a monitored application and understand which configuration checks passed or failed.

## Scope and acceptance criteria

- [ ] Registration/update form fields and payload match the confirmed Registry schema; generated IDs remain server-owned.
- [ ] Dry-run validation saves nothing, shows per-connection status/details, and preserves input on failure.
- [ ] Real connection check results are clearly distinguished from local mock results.
- [ ] Environment count/allowed environments and runbook/knowledge fields follow an explicit product decision; no extra environments are silently accepted or discarded.
- [ ] Secret references are write-only identifiers; credential values never render or persist in browser storage.
- [ ] Update, pause/resume, retest, and delete actions show pending/success/failure states and use server results.
- [ ] Destructive actions use the existing confirmation pattern and report the affected application/environment.

## Dependencies and decisions

Registry OpenAPI, `POST /api/registrations/validate` check semantics, source support by environment, multi-environment policy, runbook field ownership, and authorization matrix. Loki/Prometheus options remain hidden in the current UI.

## Contribution guide

1. Confirm with product/backend whether MVP v-1 remains Production-only and whether runbooks are editable in the frontend.
2. Update application types, data-access calls, mock fixtures, OpenAPI examples, and registry form together.
3. Add tests for create/edit validation, environment serialization, generated identifiers, dry-run non-persistence, and source check failures.
4. Manually review drawer keyboard/focus behavior, confirmation flow, narrow viewport, and light/dark mode.
5. Run `npm test -- --watch=false` and `npm run build`; link screenshots and contract decisions in the PR.
6. Follow the shared [CONTRIBUTING guide](../../CONTRIBUTING.md).
