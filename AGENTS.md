
# AGENTS.md — BRS Connect

## 1. Project Overview

BRS Connect is a mobile-first car repair and maintenance booking platform for a UK-based business operating initially in Manchester.

The platform consists of:

- Customer application for browsing services and booking appointments.
- Admin application for managing workshops, services, bookings, customers, and payments.
- Backend API for business logic, booking management, availability, and payments.

The initial launch supports one workshop. The architecture and database must support multiple workshops in the future.

### Business Scope

BRS Connect provides car repair and maintenance services only.

Explicitly out of scope:
- Vehicle recovery.
- Towing services.
- Vehicle transportation.
- Roadside assistance.

Do not introduce these features unless explicitly requested.

Also out of scope, matching the database design: dispatch, driver management, mechanic assignment, inventory management, and advanced repair job management.

---

## 1.1 POC implementation mode

The current implementation is a client-facing interactive proof of concept. This section applies only to that POC. It does not replace the production architecture, business rules, or database design elsewhere in this file.

The POC demonstrates the product, lets a client explore the workflows, and collects feedback before production development. User experience, a working demonstration, visual quality, and implementation speed come first.

For this POC only:

- Do not implement Fastify, Prisma, PostgreSQL, Docker, Stripe, or any other external service.
- Keep `apps/api`, `database`, and `infrastructure` reserved for the production implementation.
- Complete the POC without waiting for milestone-by-milestone approval. Section 9 still applies to production work.
- Put business calculations behind asynchronous service interfaces and mock providers, not in presentation components.
- Persist demo data in the browser only, on one shared origin, so the customer and admin applications see the same bookings, prices, hours, and capacity.
- Keep those service interfaces replaceable by HTTP providers later, so the frontend does not need to be rewritten when the API arrives.
- Branding is provisional until approved brand assets exist.

Production requirements remain in force for later milestones: the API owns availability, prices, VAT, and payment state; webhooks are verified; card data is never stored; money is integer pence; timestamps are UTC; the workshop timezone is `Europe/London`.

Demo-only stand-ins, which must not be copied into production:

- Password hashes are a prefixed SHA-256 digest so the browser demo has no plaintext passwords. Production must use a memory-hard password hash.
- Online payment uses a provider id of `demo`. It is not Stripe and must not be presented as a real charge.
- The in-browser store serialises writes in one tab. That stands in for the PostgreSQL workshop lock. It is not a multi-user database.

---

## 2. Business Rules

Treat the following as confirmed project requirements unless explicitly marked as provisional.

### General

- Target market: United Kingdom.
- Initial location: Manchester.
- Currency: GBP (£).
- Customer-facing prices must include VAT.
- Guest checkout must be supported.
- Customer registration is optional.
- Store all monetary values as integer pence.
- Store timestamps in UTC.
- Use `Europe/London` as the workshop timezone.

### Workshop

Initial operating hours are provisional defaults:

- Monday–Friday: 09:00–18:00
- Saturday: 09:00–14:00
- Sunday: Closed

Operating hours must be configurable through the Admin application.

The system must support:
- Multiple workshops in the future.
- Workshop-specific services and prices.
- Configurable appointment capacity.
- Configurable service durations.
- Workshop holidays and closure dates.

Do not hardcode provisional hours or capacity values into business logic.

### Services

- Services have categories.
- Each service has a configurable duration.
- Prices are workshop-specific.
- Services can be enabled or disabled.
- Customers can select multiple services if the booking rules permit it.
- Service prices, VAT rates, names, and durations must be snapshotted in booking records.

Changing a service price must not change historical bookings.

### Appointments

- Customers select a date and available appointment slot.
- Availability must be calculated by the backend.
- The frontend must never determine final booking availability.
- Appointment capacity must not be oversubscribed.
- Temporary appointment reservations must expire if payment is not completed.
- Capacity calculations must account for service duration and overlapping bookings.
- Use concurrency-safe database transactions when reserving appointment capacity.

Appointment interval and capacity values are configurable defaults, not confirmed business decisions.

### Payments

- Recommended payment gateway: Stripe.
- Online bookings require 100% upfront payment.
- Payments are processed in GBP.
- Use Stripe Checkout initially.
- A booking is confirmed only after a verified Stripe webhook confirms successful payment.
- Never trust the payment success redirect as proof of payment.
- Verify webhook signatures.
- Implement webhook idempotency.
- Do not store card numbers, CVV, or sensitive card details.

Keep payment provider integration behind an abstraction so another provider can be introduced later.

### Admin and Offline Payments

The Admin application must support:

- Creating bookings manually.
- Recording offline payments.
- Viewing payment status.
- Managing services and categories.
- Managing prices and service durations.
- Managing workshop hours and capacity.
- Managing holidays and closures.
- Managing customers and vehicles.
- Viewing booking history.

Offline payments must not create fake Stripe transactions.

Payment methods such as cash, bank transfer, and card terminal are examples pending business confirmation.

### Cancellation and Refunds

Online customer cancellation and refund functionality are not part of the initial MVP.

However, do not assume that this removes any applicable UK consumer rights or legal obligations.

Keep the architecture extensible for future cancellation and refund workflows.

---

## 3. Technical Architecture

Use a modular monolith with an API-first architecture.

Avoid premature microservices and unnecessary infrastructure.

### Proposed Technology Stack

- Language: TypeScript.
- Frontend: React.
- Frontend build tool: Vite.
- Styling: Tailwind CSS.
- Backend: Node.js with Fastify.
- Database: PostgreSQL.
- ORM: Prisma.
- Validation: Zod.
- Package manager: pnpm.
- Monorepo: pnpm workspaces.
- Unit/integration testing: Vitest.
- End-to-end testing: Playwright.
- Containerization: Docker.
- CI/CD: GitHub Actions.

Before introducing or upgrading dependencies, verify compatibility with the existing repository and supported Node.js version.

Do not introduce alternative frameworks or libraries without explaining why they are needed.

---

## 4. Repository Architecture

Follow this proposed structure, subject to approval during the repository setup phase:

```text
apps/
  customer-web/
  admin/
  api/

packages/
  ui/
  shared-types/
  validation/
  api-client/
  config/

database/
  prisma/

infrastructure/
  docker/

docs/
  requirements/
  architecture/
  database/
  api/
  implementation/
  decisions/

scripts/
.github/
```

Keep customer and admin applications separate while sharing reusable components, types, validation, and API client packages.

The backend must own all business logic and data validation.

Do not duplicate business rules across frontend applications.

---

## 5. Coding Standards

### General

- Use TypeScript wherever possible.
- Prefer strict TypeScript configuration.
- Avoid `any`.
- Use meaningful variable, function, component, and file names.
- Keep functions focused and small.
- Avoid unnecessary abstractions.
- Follow consistent formatting and linting rules.
- Handle errors explicitly.
- Do not silently swallow errors.
- Do not commit secrets or credentials.

### Frontend

- Design mobile-first.
- Customer experience must feel like a mobile application, not a desktop website squeezed into a mobile screen.
- Use responsive layouts for tablets and desktops.
- Prioritize simple navigation and clear booking flows.
- Provide loading, empty, error, and success states.
- Ensure accessible controls and forms.
- Keep API communication separate from presentation components.
- Reuse shared UI components where appropriate.

### Backend

- Use modular feature-based organization.
- Separate routes, controllers/handlers, services, repositories, and schemas where appropriate.
- Validate all incoming requests.
- Do not trust frontend-provided prices, VAT, appointment availability, or payment status.
- Keep business logic out of route handlers.
- Use structured logging.
- Return consistent API error responses.
- Protect all admin endpoints with authentication and authorization.

### Database

- Use Prisma migrations for schema changes.
- Never modify production database schemas manually.
- Add appropriate indexes and unique constraints.
- Use foreign keys and appropriate deletion rules.
- Use transactions for multi-step operations.
- Preserve booking and payment history.
- Use integer pence for monetary values.
- Store VAT rates in basis points.
- Use UTC timestamps.

---

## 6. Security Requirements

- Hash passwords using a secure password-hashing algorithm.
- Use secure session or authentication mechanisms.
- Protect cookies with appropriate HTTP-only, Secure, and SameSite settings.
- Implement CSRF protection where applicable.
- Apply rate limiting to sensitive endpoints.
- Verify Stripe webhook signatures.
- Validate and sanitize external input.
- Restrict admin APIs using authorization checks.
- Store secrets in environment variables or an approved secrets manager.
- Never expose backend secrets to frontend applications.
- Maintain audit logs for important administrative actions.
- Consider GDPR requirements for personal data, retention, and deletion.

---

## 7. API Standards

- Use REST APIs initially.
- Prefix endpoints with `/api/v1`.
- Validate requests and responses.
- Maintain consistent response and error formats.
- Document APIs using OpenAPI.
- Keep API contracts reusable between frontend applications.
- Never expose internal database models directly as public API contracts.

---

## 8. Testing Requirements

- Write unit tests for business logic.
- Write integration tests for API endpoints.
- Test appointment capacity and overlapping bookings.
- Test concurrent booking attempts.
- Test payment webhook idempotency.
- Test payment success and failure scenarios.
- Test guest checkout.
- Test manual admin bookings.
- Test offline payment recording.
- Add Playwright tests for critical customer and admin journeys.

Do not consider a feature complete without appropriate tests.

---

## 9. Implementation Workflow

This project must be implemented incrementally using Cursor.

Section 1.1 is the exception for the interactive POC. Production milestones still follow the steps below.

For every milestone:

1. Understand the requirement.
2. Inspect the existing codebase.
3. Prepare an implementation plan.
4. Identify affected files and dependencies.
5. Explain architectural decisions.
6. Wait for approval before implementation when the change is significant.
7. Implement only the approved scope.
8. Run relevant tests, linting, and type checks.
9. Review the Git diff.
10. Summarize completed work and remaining issues.

Do not implement multiple major milestones in one step.

Do not modify unrelated files.

Do not install unnecessary dependencies.

Do not run destructive commands without explicit approval.

Do not assume missing business requirements. Ask for clarification or document assumptions.

---

## 10. Documentation

Keep project documentation updated as implementation progresses.

Maintain:

- Product requirements document.
- Architecture documentation.
- Database schema and ERD.
- API documentation.
- Implementation roadmap.
- Deployment documentation.
- Architecture Decision Records (ADRs).

Document important assumptions and decisions.

---

## 11. Important Instructions for Cursor

Act as a senior software architect and engineer working on BRS Connect.

Prioritize:

1. Correct business logic.
2. Mobile-first user experience.
3. Security and data integrity.
4. Maintainable and modular architecture.
5. Performance and reliability.
6. Low operational complexity and cost.
7. Future extensibility.

Do not over-engineer the MVP.

Do not invent business requirements.

Do not change the approved architecture without explaining the reason and obtaining approval.

Always explain what you plan to do before making significant changes.

Keep the implementation aligned with the BRS Connect business requirements.
