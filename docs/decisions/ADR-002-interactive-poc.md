# ADR-002: Interactive POC with a shared browser store

## Status

Accepted for the proof of concept. This does not supersede [ADR-001](ADR-001-architecture.md). The production system remains a modular monolith with a Fastify API and PostgreSQL.

## Context

The client needs to explore BRS Connect before production development. Milestones 0 and 1 are complete, and the database design is drafted. Building the API, database, and payment gateway now would slow down feedback on the booking and administration workflows.

The customer and admin applications must show the same bookings, prices, hours, and capacity. Browser storage is not shared across ports, domains, or subdomains.

## Decision

- Build `apps/customer-web` and `apps/admin` now. Leave `apps/api`, `database`, and `infrastructure` unused.
- Define domain models in `@brs/shared-types` aligned with the drafted database design, using camelCase in TypeScript.
- Validate service inputs with Zod in `@brs/validation`.
- Expose asynchronous services from `@brs/api-client` for authentication, customers, vehicles, workshops, the catalogue, availability, bookings, payments, dashboard statistics, and workshop settings.
- Implement those services with a mock provider. Pages do not read `localStorage` or import seed data.
- Keep the mock database in `localStorage` under one origin. `pnpm dev` serves the customer application at `/` and the admin application at `/admin/` on port 4000.
- Calculate VAT, appointment slots, capacity, booking transitions, and payment results inside the mock provider. The screens display the results.
- Simulate online payment with provider id `demo`. Do not create Stripe objects. Offline payments have no provider reference.
- Use a provisional wordmark. There are no approved brand assets and no third-party photographs.

## Consequences

- A client can book as a guest, register, pay with the demonstration card, and see that booking in the admin application on the same browser.
- An administrator can change a price, the hours, or the capacity, and the customer application updates after a refresh or in another tab on the same origin.
- The data is not a shared multi-user database. Clearing the site data, or using another browser or device, shows a fresh copy of the sample workshop.
- Replacing the mock provider with an HTTP provider should not require a rewrite of the screens, provided the service methods stay stable.
- Production still needs the PostgreSQL workshop lock, verified webhooks, and a memory-hard password hash. The POC substitutes a single-tab write queue, a simulated provider event, and a prefixed SHA-256 digest.
