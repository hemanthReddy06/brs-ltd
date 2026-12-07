# Implementation roadmap

| ID  | Milestone                           | Status      |
| --- | ----------------------------------- | ----------- |
| M0  | Repository preparation              | Completed   |
| M1  | Project foundation                  | Completed   |
| M2  | Database design and setup           | In progress |
| M3  | Backend foundation                  | Not started |
| M4  | Core business modules               | Not started |
| M5  | Appointment and availability engine | Not started |
| M6  | Customer application                | Not started |
| M7  | Stripe payment integration          | Not started |
| M8  | Admin application                   | Not started |
| M9  | Testing and deployment              | Not started |
| P0  | Interactive client POC              | Completed   |

M1 established the workspace, toolchain, and documentation. M2.1 database design is drafted in `docs/database/` and is awaiting review. Prisma, migrations, Docker, and the production API have not been started.

P0 is a browser-local demonstration of the customer and admin applications. It does not complete M2–M9. The POC notes are in [POC.md](POC.md) and [ADR-002](../decisions/ADR-002-interactive-poc.md).
