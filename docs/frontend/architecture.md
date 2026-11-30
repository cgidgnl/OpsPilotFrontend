# Frontend architecture

## Starting point

The app is scaffolded with Angular 22.3, standalone components, Angular Router, strict TypeScript settings, and the CLI's current file naming convention. The current root view is still the Angular welcome template. The proposal below grows that scaffold without moving backend responsibilities into the browser.

## Proposed feature organization

Organize by user-facing feature so each area can evolve independently. Names are conceptual; adopt the repository's established conventions when implementation begins.

```text
src/app/
  core/                 # app shell, navigation, auth/permission integration, global errors
  shared/               # reusable status, severity, table, empty/loading, evidence UI
  features/
    overview/
    incidents/          # queue and incident detail
    applications/
    integrations/
    settings/
  data-access/           # typed API clients and transport adapters
  app.routes.ts
```

Keep feature pages and components focused. Lazy-load feature routes. Place shared visual primitives in `shared`; avoid turning it into a general-purpose bucket for feature behavior.

## State and data access

- Use Angular signals for local interaction state such as selected filters, expanded panels, and view preferences; derive display values with `computed`.
- Keep server communication behind typed feature-facing services. Components should not assemble raw URLs or duplicate transport/error handling.
- Choose the Angular async mechanism per endpoint after confirming API semantics. Keep request state explicit: loading, success, empty, partial, stale, and error.
- Keep server-owned incident and policy state separate from temporary form and view state. Refresh or reconcile after actions using the backend response as the source of truth.
- Use reactive or Signal Forms according to the form's complexity and the stable APIs available in Angular 22; agree on validation behavior with the API contract.

## Application shell

The shell should provide the primary navigation, current environment/workspace context, user/role affordance, global notifications, and a main content region. Feature routes own their page titles, filters, and domain-specific actions. Preserve a clear focus order and announce important async outcomes to assistive technology.

## API and deployment boundary

Use a configurable API base URL so the same build can target the local Docker Compose backend or a cloud environment. Do not embed credentials or backend secrets in browser assets. The browser should call the platform's authenticated application API; MCP remains a backend-facing interface for external agents.

For incident updates, first agree on polling, server-sent events, or WebSockets with the backend. Keep transport details behind a frontend adapter so screens can handle reconnects and stale data consistently.

## Cross-cutting UI requirements

- Design for desktop operational workflows and responsive tablet/mobile reading.
- Make severity and status understandable through text and icon/shape as well as color.
- Provide keyboard access, visible focus, labeled controls, and accessible status announcements.
- Give evidence source, time range, and last-updated time a consistent presentation.
- Treat destructive or consequential actions as explicit, permission-aware flows with pending, success, failure, and audit-visible outcomes.
- Avoid showing a recommendation as an executed action; distinguish suggestion, approval, execution, and result states.

## Typography and component-library recommendation

### Readability baseline

Use a 16px default type size, 14px minimum for body/supporting copy, and 12px minimum for metadata and labels. Dense table cells may use 13px only when a review shows it remains readable. Do not use text below 12px for essential information. Preserve browser zoom and let layouts grow when users enlarge text.

### Framework choices

These serve different purposes:

| Option | Best fit | Trade-off |
| --- | --- | --- |
| Angular Material + CDK | Angular-native controls, menus, dialogs, forms, tables, accessibility patterns, and themeable typography/density | Material has a recognizable visual language; advanced operational grids may need composition or custom work. |
| Tailwind CSS | Utility classes for rapidly composing custom layouts and responsive styling | It is a styling utility framework, not a complete dashboard component library; it will not supply incident tables, menus, or accessible dialogs by itself. |

**Decision:** Use Tailwind CSS v4 for utility styling, with the existing application CSS tokens as the source of truth for typography, color, and status. Keep feature-specific styles where they describe reusable visual patterns; use Tailwind utilities for straightforward layout, spacing, responsive behavior, and type. Tailwind does not provide dashboard controls, so build accessible interaction patterns with native elements or evaluate a component library separately if a future feature needs one.

Tailwind uses its v4 PostCSS integration in `.postcssrc.json` and is imported in `src/styles.css`. Do not add a v3 `tailwind.config.js` or `@tailwind` directives. See the [official Tailwind Angular installation guide](https://tailwindcss.com/docs/installation/framework-guides/angular).

### Appearance preference

The app supports light and dark themes. On first visit, follow the operating system preference; after the user toggles the theme, persist that explicit choice in browser storage. Put the selected theme on the document root so global tokens and feature styles share the same mode. Keep semantic foreground, surface, border, focus, and status colors in the global theme tokens, and preserve the same content hierarchy and accessible focus treatment in both modes.
