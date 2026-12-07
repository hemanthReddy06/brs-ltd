# ADR-001: Modular monolith and pnpm monorepo

## Status

Accepted

## Context

BRS Connect needs a customer booking application, an admin portal, and one backend for a UK workshop. The first release serves one workshop. The data model must allow more workshops later. Booking, pricing, availability, and payment rules need one owner and a low operational cost.

Business requirements remain in `AGENTS.md`.

## Decision

- Use a modular monolith. The API is one deployable application with feature modules.
- Keep the architecture API-first. Applications call the API. The API owns availability, prices, VAT, and payment state.
- Use a pnpm workspace monorepo.
- Keep the customer application and the admin application in separate packages.
- Keep business logic in the shared backend. Do not copy it into either application.
- Put the database package at `database`. Only the API consumes it. Frontends do not import Prisma or the generated client.
- Name internal packages with the `@brs` scope.
- Design both the customer application and the admin application mobile-first, with a mobile application-like experience on smartphones. Desktop and tablet experiences are responsive adaptations of that layout.

## Why this is not a microservice system

Separate services would add network failures, coordinated deploys, and distributed transactions before the booking rules are proven. A modular API keeps those rules in one codebase and one transaction boundary. A module can move to its own service later if operations require that split.

## Consequences

- The first release deploys one API, one database, and two applications.
- Customer and admin experiences can change independently and still share types, validation, and the API client.
- Availability and payment state cannot be decided in the browser.
- Shared UI must work on a phone for both the booking flow and the admin portal.
- Extracting a service later starts from a module boundary, not from a rewrite of the business rules.
