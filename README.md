# OpsPilot AI frontend

Angular 22.3 MVP v-1 for the OpsPilot AI operations dashboard. The frontend currently uses a local mock API for application registration/configuration and incident investigation/review. It is not the backend service described by the [Service Design Proposal draft](docs/frontend/service-design-alignment.md).

## Run locally

Start the mock API in one terminal:

```bash
npm run mock:api
```

Start Angular in another terminal:

```bash
ng serve
```

Open `http://localhost:4200/`. The development app targets `http://127.0.0.1:4301/api`; production defaults to relative `/api`. The mock is local-only, stores writes in memory, and resets them when restarted.

## Frontend status

Implemented against mock: overview, role-preview shell, application registry/configuration with one Production environment, connection-check feedback, incident list/detail, investigation, human decision, and audit views. The mock simulates responses; it does not connect to SBA or source systems, run AI, persist audit data, send notifications, or execute remediation. Recommended actions remain manual.

The service proposal describes seven internal Spring Modulith modules. Their proposal status and the frontend/API mapping are tracked in [docs/frontend/service-design-alignment.md](docs/frontend/service-design-alignment.md). The proposal is a draft and is not a backend implementation commitment.

## Documentation

- [Frontend documentation index](docs/frontend/README.md)
- [Implementation roadmap and status](docs/frontend/roadmap.md)
- [Service design proposal alignment](docs/frontend/service-design-alignment.md)
- [Mock API contract and run details](docs/frontend/mock-api/README.md)
- [Project collaboration guide](CONTRIBUTING.md)
- [MVP v-1 backlog](docs/backlog/README.md)

## Angular CLI

This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 22.3.0. Use `ng generate component component-name` to scaffold a component. Run `ng build` to build the app. Unit tests use Vitest and can be run with `ng test`.
