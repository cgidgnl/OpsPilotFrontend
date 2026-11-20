# Frontend user flows

These diagrams show proposed browser interactions. Backend operations are shown as API calls; they do not imply that the frontend performs investigation or action execution itself.

## Local mock role sign-in

1. Open `/login` and choose Platform admin, Operator, Engineer, or Viewer.
2. Continue to `/overview`; the selected mock persona is stored in the current browser tab's `sessionStorage`.
3. The overview displays the persona's mock capabilities and clearly labels the session as local-only.
4. Sign out or switch role to clear the mock session and return to `/login`.

The route guard only protects this frontend preview. It is not an authentication or authorization mechanism. Production access must use the identity provider/session and server-issued capabilities described in [the domain model](./domain-model.md).

## Incident investigation and human decision

![Incident investigation and human decision flow](./diagrams/incident-review.svg)

[Open the incident flow diagram](./diagrams/incident-review.svg)

The engineer moves from incident discovery to evidence review and a decision. If authorized, approval or rejection is submitted to the application API. The backend returns the authoritative result, which the UI shows in the audit timeline.

## Application health to incident

![Application health to incident flow](./diagrams/application-health.svg)

[Open the application health diagram](./diagrams/application-health.svg)

From Overview or Applications, users select an application and environment, review health and data freshness, then open a related incident when one exists. Otherwise, the UI shows the appropriate healthy, no-incident, or unavailable state.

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
