# BRS Connect

BRS Connect is a mobile-first booking platform for car repair and maintenance. The first workshop is in Manchester, United Kingdom. Customer prices are in GBP and include VAT.

## Business scope

The platform books repair and maintenance only. Vehicle recovery, towing, transportation, and roadside assistance are out of scope.

Customers can check out as guests. Registration is optional. One API owns pricing, availability, and payment rules. The customer and admin applications do not duplicate those rules.

Confirmed business requirements stay in `AGENTS.md`.

## Approved technology stack

Installed for the foundation:

| Tool              | Version                          |
| ----------------- | -------------------------------- |
| Node.js           | 24.22.3 (engine `>=24.22.0 <25`) |
| pnpm              | 11.24.0 (engine `>=11.24.0 <12`) |
| TypeScript        | 6.0.3                            |
| ESLint            | 10.16.0                          |
| typescript-eslint | 8.74.0                           |
| @eslint/js        | 10.0.1                           |
| Prettier          | 3.10.2                           |
| @types/node       | 24.19.4                          |

React, Vite, Tailwind CSS, Fastify, PostgreSQL, Prisma, Zod, Vitest, Playwright, and Stripe are approved for later milestones. They are not installed yet.

## Repository structure

```text
apps/
  customer-web/          Customer application
  admin/                 Admin application
  api/                   Shared Fastify API
packages/
  config/                Reserved for a shared config package
  ui/                    Shared UI
  shared-types/          Shared contract types
  validation/            Shared request and response schemas
  api-client/            Typed API client
database/                Database package, consumed only by the API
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
.github/workflows/
```

pnpm workspace globs are `apps/*`, `packages/*`, and `database`. A directory is linked when it has a package manifest. Internal packages use the `@brs` scope, for example `@brs/api` and `@brs/database`.

TypeScript, ESLint, and Prettier configuration lives at the repository root. `packages/config` is reserved so those settings are not copied into a second package before an application needs them.

`tsconfig.base.json` sets strict compiler options and does not choose a frontend or backend environment. Each application will extend it and set `module`, `moduleResolution`, `lib`, `types`, and `jsx`.

## Mobile-first experience

Both the customer application and the admin application must be designed mobile-first and provide a mobile application-like experience on smartphones.

Desktop and tablet experiences should be responsive adaptations.

This milestone does not add UI components or screens.

## Prerequisites

- Node.js 24.22.3. `.nvmrc` pins this version.
- pnpm 11.24.0.
- Git.

Docker is not required until the database milestone.

## Install dependencies

From the repository root:

```bash
pnpm install
```

`engineStrict` is enabled in `pnpm-workspace.yaml`. Installation fails when Node.js or pnpm is outside the `engines` range. To confirm a lockfile install:

```bash
pnpm install --frozen-lockfile
```

## Root commands

| Command             | What it checks                       |
| ------------------- | ------------------------------------ |
| `pnpm lint`         | ESLint for JavaScript and TypeScript |
| `pnpm format`       | Prettier write                       |
| `pnpm format:check` | Prettier check                       |

`dev`, `build`, `typecheck`, `test`, and `clean` are not root scripts. No application package defines them, so a root script would pass without checking anything. When a workspace package adds one of those scripts, wire the root command to:

```bash
pnpm --recursive --if-present run <script>
```

`clean` should remove that package's own build output once the package produces output. Type-aware ESLint rules stay disabled until an application tsconfig includes source files.

## Branching

Current work stays on `development`. Do not add branches for the foundation. Do not commit secrets, environment files, or `node_modules`. Example environment files named `.env.example` may be committed later. The first Git commit is waiting for review.

## Implementation status

Milestone 1, project foundation, is complete. The milestone list is in `docs/implementation/ROADMAP.md`. No customer, admin, API, or database application is scaffolded.
