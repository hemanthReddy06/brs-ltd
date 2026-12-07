# Database design

Status: proposed for review (Milestone 2.1). This document does not create a Prisma schema, migration, or running database.

The dictionary in [DATA_DICTIONARY.md](DATA_DICTIONARY.md) is the column-level specification. The diagram is in [ERD.md](ERD.md). Capacity, booking state, and payments are specified in the companion documents. Unconfirmed choices are listed in [OPEN_DECISIONS.md](OPEN_DECISIONS.md).

## Scope

BRS Connect stores workshop configuration, customers, vehicles, bookings, appointment capacity, and payments for car repair and maintenance in the United Kingdom. The first workshop is in Manchester. The schema allows more workshops later.

PostgreSQL is the source of truth for availability, prices, VAT snapshots, and payment state. The API will enforce these rules. The customer and admin applications will not.

In scope for the MVP model:

- One or more workshops, with their own hours, closures, capacity, prices, and durations.
- A shared service catalogue with categories.
- Guest checkout and optional customer registration.
- Vehicles and historical booking snapshots.
- Temporary appointment holds and confirmed appointments.
- Online Stripe Checkout payments and offline payments recorded by an administrator.
- One administrator account as an operational starting point, without a schema limit that blocks a second administrator.
- Audit of booking transitions and administrative changes.

Out of scope for the schema and the product:

- Vehicle recovery, towing, transportation, roadside assistance, dispatch, and drivers.
- Customer-facing cancellation and refund workflows.
- Card numbers, CVV, or any other sensitive card data.
- A third-party vehicle-registration lookup.
- Redis, distributed locks, and an external scheduling service.

Provisional operating hours, appointment interval, and capacity numbers are configuration values. They are not schema defaults and they are not confirmed business rules.

## Conventions

| Topic                 | Decision                                                                                                                                                                     |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Table names           | Plural `snake_case`                                                                                                                                                          |
| Column names          | `snake_case`                                                                                                                                                                 |
| Primary key           | `id uuid`, supplied by the application                                                                                                                                       |
| Foreign key           | `{table_singular}_id`                                                                                                                                                        |
| Identifier version    | UUID version 7 is preferred because index order follows creation time. UUID version 4 is acceptable if the later Prisma default is used. Values are not sequential integers. |
| Public reference      | `bookings.public_reference` is a separate unique text value. It is the value shown to customers. It is not the primary key.                                                  |
| Timestamps            | `timestamptz`, stored in UTC                                                                                                                                                 |
| Local workshop times  | `time without time zone` for weekly hours. `date` for closure days. Both are interpreted in `workshops.timezone`.                                                            |
| Money                 | `bigint` counts of pence. The unit is integer pence. `bigint` is used so line totals and future aggregates are not limited by a 32-bit integer.                              |
| VAT                   | `integer` basis points. 2000 means 20.00%. The schema does not assume that rate.                                                                                             |
| Currency              | `char(3)` value `GBP` on every money-bearing row                                                                                                                             |
| Status values         | `text` plus a `CHECK` constraint, in lower snake case. Native PostgreSQL enums are avoided so a later status can be added by replacing a constraint.                         |
| Deletion              | Financial and booking rows are retained. Parent deletes use `ON DELETE RESTRICT` except `sessions`, which use `ON DELETE CASCADE`.                                           |
| Configuration changes | Update the current row. The previous value is copied into `audit_logs`. Historical bookings keep their own snapshots.                                                        |

`created_at` defaults to `now()`. Mutable rows also have `updated_at`. A later migration can maintain `updated_at` with a trigger. Append-only tables do not have `updated_at`.

## Domain decisions

### Identity and access

MVP entities: `users`, `sessions`.

A `users` row is a login identity. `role` is either `administrator` or `customer`. One role per account is enough for the MVP, so `roles` and `user_roles` are future tables. The first release needs one administrator. The schema still allows another administrator without a migration.

`sessions` stores the hash of a cookie session token, not the raw token. Password hashes live only on `users.password_hash`. The hash string identifies its algorithm. Plain-text passwords are not stored.

Customer registration is optional. A customer login is a `users` row with `role = customer`. Guest checkout does not create a user.

Future: password-reset tokens, finer permissions, and more than one role per user.

### Customers and guests

MVP entity: `customers`.

A guest and a registered customer share this table. `user_id` is null for a guest. It is unique when present, so one login maps to one customer profile.

Email is unique on `users` because it is the login name. Email is not unique on `customers`. Two guest bookings can carry the same address, and a later erasure clears the address. Matching or merging those rows is an explicit later action. The schema does not merge them.

The customer row holds the current contact details. Each booking copies the name, email, and phone into snapshot columns. A later edit to the customer does not change a past booking.

Erasure sets identity columns to null and sets `anonymised_at`. The row remains so booking foreign keys stay valid. Financial amounts and service snapshots remain. Whether booking snapshots of name, email, phone, and registration must also be cleared is a legal decision in [OPEN_DECISIONS.md](OPEN_DECISIONS.md).

### Vehicles

MVP entity: `vehicles`.

A customer can have many vehicles. A booking refers to one vehicle and copies the registration and descriptive fields onto the booking.

The registration is stored normalised: uppercase, with spaces removed. It is unique for one customer among rows that have not been anonymised. It is not unique across customers and it is not immutable. Plates are transferred, retyped, and reused. There is no DVLA or other lookup integration.

Make, model, colour, and year are optional workshop notes. They are not required to book.

### Workshops

MVP entity: `workshops`.

The table holds the Manchester workshop and any later site. Time zone, concurrent vehicle capacity, appointment interval, and reservation hold length are columns on the workshop. The confirmed time zone for the first workshop is `Europe/London`, stored on the row. Hours and capacity numbers are not hard-coded.

Deactivating a workshop sets `is_active` false. Workshops that have bookings are not deleted.

### Service catalogue

MVP entities: `service_categories`, `services`, `workshop_services`.

`services` is the shared definition: category, name, slug, and description. It has no price and no duration. Those differ by workshop and live on `workshop_services`, together with `is_enabled`. A workshop sells a service only when that join row exists and is enabled.

`service_price_history` is excluded. Booking line snapshots preserve what the customer was charged. An administrative price change is written to `audit_logs` and updates the current `workshop_services` row. A separate price-history table would duplicate those two records.

### Hours and closures

MVP entities: `workshop_hours`, `workshop_closures`.

Weekly hours are one row per ISO weekday, in local wall time. A closed day has `is_closed` true and null times. Split shifts and partial-day closures are future shapes. Closure rows are inclusive local dates. The provisional Monday-to-Saturday hours are seed data for a later milestone, not defaults in this design.

### Appointment capacity

MVP entity: `appointment_reservations`.

The workshop has one concurrent vehicle capacity. A booking occupies one unit from `starts_at` until `ends_at`. Named bays and `reservation_allocations` are excluded until the business needs them. A separate `capacity_rules` timetable is excluded for the same reason. The count and the interval can still be changed by an administrator.

The concurrency design is in [APPOINTMENT_CAPACITY.md](APPOINTMENT_CAPACITY.md).

### Bookings

MVP entities: `bookings`, `booking_items`, `booking_status_history`.

`bookings` is the commercial record. `booking_items` are the priced service snapshots. `booking_status_history` is append-only. Booking status and payment status are different columns on different tables.

The state machine is in [BOOKING_LIFECYCLE.md](BOOKING_LIFECYCLE.md).

`DRAFT` is excluded. A booking row is created only when a slot is reserved and the customer, vehicle, and services are known.

### Payments

MVP entities: `payments`, `payment_events`, `payment_exceptions`.

`payments` is one attempt. Online and offline attempts share the table and are distinguished by `method`. Offline rows have no Stripe identifiers. Provider event ids are unique, which makes duplicate webhooks idempotent.

`payment_exceptions` is included because a taken payment can miss its appointment. The MVP does not refund that case automatically.

Details are in [PAYMENT_MODEL.md](PAYMENT_MODEL.md).

### Notifications

No notification table is included. Sending email or SMS is not a confirmed MVP requirement. A later outbox table can sit beside bookings without changing the booking or payment model.

### Audit

MVP entity: `audit_logs`.

This is the record of administrative changes: prices, durations, hours, closures, capacity, interval, hold length, and offline payment recording. It is append-only. Metadata stores ids and before/after values for configuration. It does not store passwords, session tokens, or card data.

Booking transitions stay in `booking_status_history`, which is easier to query as a state trail. The two tables have different jobs.

## Ownership

| Data                                                    | Owner                                                                       |
| ------------------------------------------------------- | --------------------------------------------------------------------------- |
| Catalogue, hours, capacity, closures, prices, durations | Workshop configuration, edited by an administrator                          |
| Availability and reservation counts                     | PostgreSQL, through one reservation transaction                             |
| Customer-facing totals                                  | Snapshots written by the API from `workshop_services` at booking time       |
| Payment success                                         | A verified provider event, or an administrator recording an offline payment |
| Login secrets                                           | `users` and `sessions`                                                      |

The browser never supplies the price, the VAT amount, the capacity decision, or the payment success flag that the API stores.

## Financial rules

Customer-facing prices are gross and include VAT. The administrator enters `workshop_services.gross_price_pence` and `vat_rate_bps`. The API derives net and VAT. It does not accept those derived amounts from the client.

For a line with gross `G` pence and rate `R` basis points:

```text
divisor = 10000 + R
net = floor((G * 10000 + divisor / 2) / divisor)
vat = G - net
```

This is half-up rounding for non-negative amounts. The invariant on every line is `gross_pence = net_pence + vat_pence`. A rate of 0 yields `net = gross` and `vat = 0`.

Each line is rounded on its own. Booking totals are the sums of the stored lines. Totals are not rounded again. Lines on one booking may use different rates.

A succeeded payment for an online booking equals `bookings.total_gross_pence`. Currency on the booking, every line, and every payment is `GBP`.

These rules describe the schema. They do not decide whether the business is VAT registered, which rate applies to which service, or whether an accountant prefers another rounding method. Those items are open.

Changing `workshop_services` does not update `booking_items` or booking totals.

## Retention and deletion

| Records                                                                  | Treatment                                                                                                                        |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Bookings, lines, reservations, payments, provider events, status history | Retained. Application deletes are not offered. Foreign keys use `RESTRICT`.                                                      |
| Customers, vehicles, users                                               | Anonymised in place. Identity columns become null. `anonymised_at` is set.                                                       |
| Sessions                                                                 | Revoked on sign-out or disablement. `ON DELETE CASCADE` from `users` applies if a user row is removed in a non-production reset. |
| Audit logs                                                               | Retained. Metadata must not hold a copy of a password, token, card, or a full customer profile.                                  |
| Provider payloads                                                        | `jsonb` on `payment_events`, already stripped of card data. How long the remaining payload is kept is open.                      |

Soft-delete flags are not used on financial rows. Hiding a payment would damage reconciliation. `is_active` and `is_enabled` are availability flags, not deletion.

## Minimum MVP table list

`users`, `sessions`, `customers`, `vehicles`, `workshops`, `service_categories`, `services`, `workshop_services`, `workshop_hours`, `workshop_closures`, `bookings`, `booking_items`, `booking_status_history`, `appointment_reservations`, `payments`, `payment_events`, `payment_exceptions`, `audit_logs`.

Excluded from the MVP: `roles`, `user_roles`, `service_price_history`, `capacity_rules`, `reservation_allocations`, `notifications`, and any refund table.
