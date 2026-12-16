# Frontend user flows

These diagrams show proposed browser interactions. Backend operations are shown as API calls; they do not imply that the frontend performs investigation or action execution itself.

## Local mock role sign-in

1. Open `/login` and choose Platform admin, Operator, Engineer, or Viewer.
2. Continue to `/overview`; the selected mock persona is stored in the current browser tab's `sessionStorage`.
3. The overview displays the persona's mock capabilities and clearly labels the session as local-only.
4. Sign out or switch role to clear the mock session and return to `/login`.

The route guard only protects this frontend preview. It is not an authentication or authorization mechanism. Production access must use the identity provider/session and server-issued capabilities described in [the domain model](./domain-model.md).

## Incident processing and human decision

![Incident investigation and human decision flow](./diagrams/incident-review.svg)

[Open the incident flow diagram](./diagrams/incident-review.svg)

The backend receives an SBA event, detects/confirms an anomaly, collects and indexes evidence, then prepares an investigation for human review. The browser reads the incident and investigation, and an authorized engineer submits `ACCEPTED`, `REJECTED`, or `NEEDS_MORE_INFO`. The backend returns the authoritative decision and exposes audit history. The frontend does not trigger the SBA event, perform evidence collection, or execute the recommended action.

## Application health to incident

![Application health to incident flow](./diagrams/application-health.svg)

[Open the application health diagram](./diagrams/application-health.svg)

From Overview or Applications, users open an application's Production environment, review registration/connection-check results and related incidents, then navigate to an incident. Detection and correlation are backend responsibilities. The current frontend POC contains only Production (`prod`); multi-environment support in the service proposal is outside the present UI scope.

## Integration configuration

![Integration configuration flow](./diagrams/integration-configuration.svg)

[Open the integration configuration diagram](./diagrams/integration-configuration.svg)

Configuration is validated by the application API. The UI keeps entered values available after validation or service errors, and reports permission failures without implying the change was saved.

## Page-state checklist

Every data-driven route should account for:

1. Initial loading and refresh.
2. Successful data with results.
3. Successful empty result.
4. Partial or stale data, including a visible freshness cue.
5. Unauthorized/forbidden response.
6. Network or service failure with a clear retry path where safe.
7. Mutation pending, success, and failure states where the page submits changes.
