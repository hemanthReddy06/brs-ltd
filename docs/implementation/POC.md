# Interactive POC

This is a client demonstration of BRS Connect. It is not the production system. The production architecture remains the modular API described in [ADR-001](../decisions/ADR-001-architecture.md). This demo is described in [ADR-002](../decisions/ADR-002-interactive-poc.md).

## Run the demo

From the repository root, with Node.js 24.22.3 and pnpm 11.24.0:

```bash
pnpm install
pnpm dev
```

Open [http://localhost:4000](http://localhost:4000). The customer application is at `/`. The admin application is at [http://localhost:4000/admin/](http://localhost:4000/admin/).

Use that address. The Vite processes on ports 5173 and 5174 are internal. Opening them directly splits browser storage, so bookings will not appear in both applications.

A production build of the same arrangement:

```bash
pnpm build
pnpm preview
```

The preview server also listens on port 4000.

## Demo sign-in

| Role          | Email                         | Password          |
| ------------- | ----------------------------- | ----------------- |
| Administrator | `admin@brsconnect.example`    | `Workshop-demo-1` |
| Customer      | `james.whitfield@example.com` | `Customer-demo-1` |

Guest checkout does not need an account. The demonstration card `4242 4242 4242 4242` simulates a successful payment. `4000 0000 0000 0002` simulates a decline. Card details are not stored.

Both applications include a Demo menu that resets the sample workshop.

## Persistence

The demo stores its data in this browser only, under the key `brs.connect.demo.v1`. It is not a shared multi-user database. Another computer, another browser, or a cleared site storage starts from the sample workshop again.

Changes survive a refresh. Tabs on `http://localhost:4000` stay in step. The customer and admin applications share that store because they are the same origin.

## What the demo implements

- Manchester workshop, fixed-price servicing and repair, GBP prices that include VAT.
- Guest checkout and optional registration.
- Appointment dates and times from workshop hours, closures, duration, and capacity.
- Simulated upfront payment. A booking is confirmed only after the simulated provider event, not because the confirmation page opened.
- Administrator bookings, offline payments, service prices and durations, hours, capacity, closures, customers, and vehicles.

Vehicle recovery, towing, roadside assistance, transportation, dispatch, driver management, mechanic assignment, inventory, and repair-job management are not included.

## Assumptions used only as sample data

These values are stored as workshop configuration or catalogue rows. They are not hard-coded business rules.

- Opening hours: Monday to Friday 09:00–18:00, Saturday 09:00–14:00, Sunday closed.
- Two vehicles at a time, 30-minute appointment grid, 120-minute unpaid hold.
- VAT at 20.00% (2000 basis points) on every sample service.
- A visit duration is the sum of the selected service durations. The database design still treats that rule as provisional.
- Offline method labels are Cash, Bank transfer, and Card terminal.

The wordmark is provisional. The illustrations are original drawings, not photographs.

## Tests

`pnpm test` covers VAT rounding, workshop-local times, slot capacity, guest checkout, price snapshots, manual bookings, offline payments, hold expiry, and simulated payment events including duplicates and a full workshop.
