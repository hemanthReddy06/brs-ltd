# Data dictionary

Status: proposed for review (Milestone 2.1). No migration is generated from this file.

Shared rules:

- Primary keys are `uuid` and are supplied by the application.
- `created_at` and `updated_at` are `timestamptz NOT NULL DEFAULT now()`.
- Money columns are `bigint` pence. VAT rates are `integer` basis points.
- `currency` is `char(3) NOT NULL` with a check that it equals `GBP`.
- Foreign keys use `ON DELETE RESTRICT` and `ON UPDATE RESTRICT` unless a table says otherwise.
- Status and role values are lowercase snake case.

The narrative for why a table exists is in [DATABASE_DESIGN.md](DATABASE_DESIGN.md).

## `users`

Login identities for administrators and registered customers.

| Column          | Type          | Null | Default  | Notes                                                |
| --------------- | ------------- | ---- | -------- | ---------------------------------------------------- |
| `id`            | `uuid`        | no   |          | Primary key                                          |
| `role`          | `text`        | no   |          | `administrator` or `customer`                        |
| `status`        | `text`        | no   | `active` | `active` or `disabled`                               |
| `email`         | `text`        | yes  |          | Login name. Null after anonymisation.                |
| `password_hash` | `text`        | yes  |          | Algorithm-identified hash. Null after anonymisation. |
| `given_name`    | `text`        | yes  |          |                                                      |
| `family_name`   | `text`        | yes  |          |                                                      |
| `created_at`    | `timestamptz` | no   | `now()`  |                                                      |
| `updated_at`    | `timestamptz` | no   | `now()`  |                                                      |
| `disabled_at`   | `timestamptz` | yes  |          |                                                      |
| `anonymised_at` | `timestamptz` | yes  |          |                                                      |

Constraints:

- Primary key on `id`.
- Check `role` in (`administrator`, `customer`).
- Check `status` in (`active`, `disabled`).
- Check `status = active` implies `email`, `password_hash`, and `anonymised_at` are respectively present, present, and null.
- Check `anonymised_at` set implies `email`, `password_hash`, `given_name`, and `family_name` are null and `status = disabled`.
- Unique index on `lower(email)` where `email` is not null.

Relationships: one optional `customers` row; many `sessions`. Referenced by booking creators, status-history actors, payment recorders, exception resolvers, and audit actors.

Delete behaviour: rows are anonymised, not removed, while they are referenced. `sessions` cascade if a user row is deleted.

## `sessions`

Hashed cookie sessions. The raw token is not stored.

| Column         | Type          | Null | Default | Notes                  |
| -------------- | ------------- | ---- | ------- | ---------------------- |
| `id`           | `uuid`        | no   |         | Primary key            |
| `user_id`      | `uuid`        | no   |         | Foreign key to `users` |
| `token_hash`   | `text`        | no   |         | Unique                 |
| `expires_at`   | `timestamptz` | no   |         |                        |
| `revoked_at`   | `timestamptz` | yes  |         |                        |
| `created_at`   | `timestamptz` | no   | `now()` |                        |
| `last_seen_at` | `timestamptz` | yes  |         |                        |
| `user_agent`   | `text`        | yes  |         |                        |
| `ip_address`   | `inet`        | yes  |         |                        |

Constraints: primary key on `id`; unique on `token_hash`; index on `(user_id, expires_at)`.

Delete behaviour: `user_id` uses `ON DELETE CASCADE`.

## `customers`

Guest and registered customer profiles. Current contact details live here. Bookings keep their own copies.

| Column          | Type          | Null | Default | Notes                                                |
| --------------- | ------------- | ---- | ------- | ---------------------------------------------------- |
| `id`            | `uuid`        | no   |         | Primary key                                          |
| `user_id`       | `uuid`        | yes  |         | Foreign key to `users`. Unique when set.             |
| `given_name`    | `text`        | yes  |         | Required by the API on create. Nullable for erasure. |
| `family_name`   | `text`        | yes  |         | Same rule as `given_name`.                           |
| `email`         | `text`        | yes  |         | Not unique.                                          |
| `phone`         | `text`        | yes  |         | Not unique.                                          |
| `created_at`    | `timestamptz` | no   | `now()` |                                                      |
| `updated_at`    | `timestamptz` | no   | `now()` |                                                      |
| `anonymised_at` | `timestamptz` | yes  |         |                                                      |

Constraints:

- Primary key on `id`.
- Unique on `user_id` where `user_id` is not null.
- Check `anonymised_at` set implies `given_name`, `family_name`, `email`, and `phone` are null.

The API requires `given_name`, `family_name`, `email`, and `phone` when it creates a customer. Those columns stay nullable so a later erasure can clear them without breaking the row.

Relationships: many `vehicles`; many `bookings`. Optional parent `users`.

Delete behaviour: `RESTRICT` from vehicles and bookings. Anonymise in place.

Business rule: duplicate guest rows are allowed. Setting `user_id` is an explicit link, and it can be set only when that user does not already have a customer.

## `vehicles`

| Column                | Type          | Null | Default | Notes                                               |
| --------------------- | ------------- | ---- | ------- | --------------------------------------------------- |
| `id`                  | `uuid`        | no   |         | Primary key                                         |
| `customer_id`         | `uuid`        | no   |         | Foreign key to `customers`                          |
| `registration_number` | `text`        | yes  |         | Normalised. Required on create. Null after erasure. |
| `make`                | `text`        | yes  |         | Optional. No external lookup.                       |
| `model`               | `text`        | yes  |         | Optional                                            |
| `colour`              | `text`        | yes  |         | Optional                                            |
| `year`                | `smallint`    | yes  |         | Optional                                            |
| `created_at`          | `timestamptz` | no   | `now()` |                                                     |
| `updated_at`          | `timestamptz` | no   | `now()` |                                                     |
| `anonymised_at`       | `timestamptz` | yes  |         |                                                     |

Constraints:

- Primary key on `id`.
- Check `year` is null or between 1900 and 2100.
- Check `registration_number` is null or matches `^[A-Z0-9]{2,16}$`.
- Unique `(customer_id, registration_number)` where `anonymised_at` is null and `registration_number` is not null.
- Index on `customer_id`.

The registration unique constraint is per customer, not global.

Delete behaviour: `RESTRICT` from bookings. Anonymise in place.

## `workshops`

| Column                         | Type          | Null | Default         | Notes                 |
| ------------------------------ | ------------- | ---- | --------------- | --------------------- |
| `id`                           | `uuid`        | no   |                 | Primary key           |
| `name`                         | `text`        | no   |                 |                       |
| `slug`                         | `text`        | no   |                 | Unique                |
| `address_line_1`               | `text`        | no   |                 |                       |
| `address_line_2`               | `text`        | yes  |                 |                       |
| `city`                         | `text`        | no   |                 |                       |
| `postcode`                     | `text`        | no   |                 |                       |
| `country_code`                 | `char(2)`     | no   | `GB`            |                       |
| `timezone`                     | `text`        | no   | `Europe/London` | Override per workshop |
| `phone`                        | `text`        | yes  |                 |                       |
| `email`                        | `text`        | yes  |                 |                       |
| `concurrent_vehicle_capacity`  | `integer`     | no   |                 | No numeric default    |
| `appointment_interval_minutes` | `integer`     | no   |                 | No numeric default    |
| `reservation_hold_minutes`     | `integer`     | no   |                 | No numeric default    |
| `is_active`                    | `boolean`     | no   | `true`          |                       |
| `created_at`                   | `timestamptz` | no   | `now()`         |                       |
| `updated_at`                   | `timestamptz` | no   | `now()`         |                       |

Constraints:

- Primary key on `id`.
- Unique on `slug`.
- Check `slug` matches `^[a-z0-9]+(?:-[a-z0-9]+)*$`.
- Check capacity is greater than 0.
- Check `appointment_interval_minutes` is between 1 and 1440.
- Check `reservation_hold_minutes` is between 1 and 10080. The upper bound is a sanity limit of seven days, not a chosen hold length.

Relationships: hours, closures, workshop services, bookings, reservations, and audit logs.

Delete behaviour: `RESTRICT` while any child exists. Deactivate with `is_active`.

The time zone default records the confirmed UK workshop zone. Capacity, interval, and hold length stay unset until an administrator supplies them.

## `service_categories`

| Column       | Type          | Null | Default | Notes       |
| ------------ | ------------- | ---- | ------- | ----------- |
| `id`         | `uuid`        | no   |         | Primary key |
| `name`       | `text`        | no   |         |             |
| `slug`       | `text`        | no   |         | Unique      |
| `sort_order` | `integer`     | no   | `0`     |             |
| `is_active`  | `boolean`     | no   | `true`  |             |
| `created_at` | `timestamptz` | no   | `now()` |             |
| `updated_at` | `timestamptz` | no   | `now()` |             |

Constraints: primary key; unique `slug`; slug format check as on workshops.

Delete behaviour: `RESTRICT` while services reference the category. Deactivate with `is_active`.

## `services`

Shared catalogue entry. No price and no duration.

| Column        | Type          | Null | Default | Notes                               |
| ------------- | ------------- | ---- | ------- | ----------------------------------- |
| `id`          | `uuid`        | no   |         | Primary key                         |
| `category_id` | `uuid`        | no   |         | Foreign key to `service_categories` |
| `name`        | `text`        | no   |         |                                     |
| `slug`        | `text`        | no   |         | Unique                              |
| `description` | `text`        | yes  |         |                                     |
| `sort_order`  | `integer`     | no   | `0`     |                                     |
| `is_active`   | `boolean`     | no   | `true`  |                                     |
| `created_at`  | `timestamptz` | no   | `now()` |                                     |
| `updated_at`  | `timestamptz` | no   | `now()` |                                     |

Constraints: primary key; unique `slug`; slug format check; index on `category_id`.

Delete behaviour: `RESTRICT` from `workshop_services` and `booking_items`. Deactivate with `is_active`.

## `workshop_services`

The workshop's price, VAT rate, duration, and availability for one shared service.

| Column              | Type          | Null | Default | Notes                      |
| ------------------- | ------------- | ---- | ------- | -------------------------- |
| `id`                | `uuid`        | no   |         | Primary key                |
| `workshop_id`       | `uuid`        | no   |         | Foreign key to `workshops` |
| `service_id`        | `uuid`        | no   |         | Foreign key to `services`  |
| `duration_minutes`  | `integer`     | no   |         |                            |
| `gross_price_pence` | `bigint`      | no   |         | VAT-inclusive              |
| `vat_rate_bps`      | `integer`     | no   |         | No assumed rate            |
| `is_enabled`        | `boolean`     | no   | `true`  |                            |
| `created_at`        | `timestamptz` | no   | `now()` |                            |
| `updated_at`        | `timestamptz` | no   | `now()` |                            |

Constraints:

- Primary key on `id`.
- Unique `(workshop_id, service_id)`.
- Check `duration_minutes > 0` and `duration_minutes <= 1440`.
- Check `gross_price_pence > 0`.
- Check `vat_rate_bps` between 0 and 10000 inclusive.

Updating price, rate, or duration does not update existing `booking_items`. The change writes `audit_logs`.

Delete behaviour: `RESTRICT` from booking lines. Disable with `is_enabled`.

## `workshop_hours`

One local opening interval per ISO weekday. Monday is 1 and Sunday is 7.

| Column        | Type          | Null | Default | Notes                         |
| ------------- | ------------- | ---- | ------- | ----------------------------- |
| `id`          | `uuid`        | no   |         | Primary key                   |
| `workshop_id` | `uuid`        | no   |         | Foreign key to `workshops`    |
| `iso_weekday` | `smallint`    | no   |         | 1–7                           |
| `is_closed`   | `boolean`     | no   |         |                               |
| `opens_at`    | `time`        | yes  |         | Local wall time, no time zone |
| `closes_at`   | `time`        | yes  |         | Local wall time, no time zone |
| `created_at`  | `timestamptz` | no   | `now()` |                               |
| `updated_at`  | `timestamptz` | no   | `now()` |                               |

Constraints:

- Primary key on `id`.
- Unique `(workshop_id, iso_weekday)`.
- Check weekday between 1 and 7.
- Check a closed day has both times null.
- Check an open day has `opens_at < closes_at`.

There is no default row for 09:00–18:00. Replacing the week is an administrative change and writes `audit_logs`.

## `workshop_closures`

Inclusive local dates. A one-day closure uses the same start and end date.

| Column        | Type          | Null | Default | Notes                      |
| ------------- | ------------- | ---- | ------- | -------------------------- |
| `id`          | `uuid`        | no   |         | Primary key                |
| `workshop_id` | `uuid`        | no   |         | Foreign key to `workshops` |
| `starts_on`   | `date`        | no   |         | Workshop-local date        |
| `ends_on`     | `date`        | no   |         | Inclusive                  |
| `reason`      | `text`        | yes  |         |                            |
| `created_at`  | `timestamptz` | no   | `now()` |                            |
| `updated_at`  | `timestamptz` | no   | `now()` |                            |

Constraints: primary key; check `ends_on >= starts_on`; index on `(workshop_id, starts_on, ends_on)`.

Overlapping closure rows are allowed. A booking is rejected when its local date intersects any of them.

## `bookings`

| Column                        | Type          | Null | Default | Notes                                    |
| ----------------------------- | ------------- | ---- | ------- | ---------------------------------------- |
| `id`                          | `uuid`        | no   |         | Primary key                              |
| `public_reference`            | `text`        | no   |         | Unique customer-facing reference         |
| `workshop_id`                 | `uuid`        | no   |         | Foreign key to `workshops`               |
| `customer_id`                 | `uuid`        | no   |         | Foreign key to `customers`               |
| `vehicle_id`                  | `uuid`        | no   |         | Foreign key to `vehicles`                |
| `created_by_user_id`          | `uuid`        | yes  |         | Administrator. Null for online checkout. |
| `status`                      | `text`        | no   |         | See lifecycle document                   |
| `source`                      | `text`        | no   |         | `online` or `admin`                      |
| `customer_given_name`         | `text`        | yes  |         | Snapshot. Nullable for erasure.          |
| `customer_family_name`        | `text`        | yes  |         | Snapshot                                 |
| `customer_email`              | `text`        | yes  |         | Snapshot                                 |
| `customer_phone`              | `text`        | yes  |         | Snapshot                                 |
| `vehicle_registration_number` | `text`        | yes  |         | Snapshot of the normalised plate         |
| `vehicle_make`                | `text`        | yes  |         | Snapshot                                 |
| `vehicle_model`               | `text`        | yes  |         | Snapshot                                 |
| `vehicle_colour`              | `text`        | yes  |         | Snapshot                                 |
| `vehicle_year`                | `smallint`    | yes  |         | Snapshot                                 |
| `currency`                    | `char(3)`     | no   | `GBP`   |                                          |
| `total_gross_pence`           | `bigint`      | no   |         | Sum of line gross                        |
| `total_net_pence`             | `bigint`      | no   |         | Sum of line net                          |
| `total_vat_pence`             | `bigint`      | no   |         | Sum of line VAT                          |
| `starts_at`                   | `timestamptz` | no   |         | Same instant as the reservation          |
| `ends_at`                     | `timestamptz` | no   |         | Same instant as the reservation          |
| `notes`                       | `text`        | yes  |         | Administrator notes                      |
| `confirmed_at`                | `timestamptz` | yes  |         |                                          |
| `completed_at`                | `timestamptz` | yes  |         |                                          |
| `cancelled_at`                | `timestamptz` | yes  |         |                                          |
| `expired_at`                  | `timestamptz` | yes  |         |                                          |
| `created_at`                  | `timestamptz` | no   | `now()` |                                          |
| `updated_at`                  | `timestamptz` | no   | `now()` |                                          |

Constraints:

- Primary key on `id`.
- Unique on `public_reference`.
- Check `status` in (`pending_payment`, `confirmed`, `expired`, `cancelled`, `completed`).
- Check `source` in (`online`, `admin`).
- Check `ends_at > starts_at`.
- Check totals are greater than or equal to 0.
- Check `total_gross_pence = total_net_pence + total_vat_pence`.
- Check `source = admin` implies `created_by_user_id` is not null, and `source = online` implies it is null.
- Check the timestamp column that matches the status is not null: `confirmed_at` when confirmed or completed, `completed_at` when completed, `cancelled_at` when cancelled, `expired_at` when expired.
- Indexes on `(workshop_id, starts_at)`, `(customer_id, created_at)`, and `(status, created_at)`.

A deferred constraint trigger, specified for the later migration, checks that the totals equal the sums of `booking_items` and that `starts_at` and `ends_at` equal the reservation. The reservation remains the capacity record.

Delete behaviour: `RESTRICT`. Bookings are not deleted by the application.

## `booking_items`

Immutable commercial snapshot of one selected service. Corrections after creation are out of scope for the MVP.

| Column                | Type          | Null | Default | Notes                              |
| --------------------- | ------------- | ---- | ------- | ---------------------------------- |
| `id`                  | `uuid`        | no   |         | Primary key                        |
| `booking_id`          | `uuid`        | no   |         | Foreign key to `bookings`          |
| `service_id`          | `uuid`        | no   |         | Foreign key to `services`          |
| `workshop_service_id` | `uuid`        | no   |         | Foreign key to `workshop_services` |
| `service_name`        | `text`        | no   |         | Snapshot                           |
| `category_name`       | `text`        | no   |         | Snapshot                           |
| `duration_minutes`    | `integer`     | no   |         | Snapshot                           |
| `currency`            | `char(3)`     | no   | `GBP`   |                                    |
| `gross_pence`         | `bigint`      | no   |         |                                    |
| `net_pence`           | `bigint`      | no   |         |                                    |
| `vat_pence`           | `bigint`      | no   |         |                                    |
| `vat_rate_bps`        | `integer`     | no   |         | Snapshot                           |
| `created_at`          | `timestamptz` | no   | `now()` |                                    |

Constraints:

- Primary key on `id`.
- Unique `(booking_id, service_id)`.
- Check `duration_minutes > 0`.
- Check `gross_pence > 0`, `net_pence >= 0`, `vat_pence >= 0`.
- Check `gross_pence = net_pence + vat_pence`.
- Check `vat_rate_bps` between 0 and 10000.
- Index on `booking_id`.

Delete behaviour: `RESTRICT`. Lines are not updated when the catalogue changes.

## `booking_status_history`

Append-only transition log.

| Column          | Type          | Null | Default | Notes                                                     |
| --------------- | ------------- | ---- | ------- | --------------------------------------------------------- |
| `id`            | `uuid`        | no   |         | Primary key                                               |
| `booking_id`    | `uuid`        | no   |         | Foreign key to `bookings`                                 |
| `from_status`   | `text`        | yes  |         | Null on the first row                                     |
| `to_status`     | `text`        | no   |         |                                                           |
| `actor_type`    | `text`        | no   |         | `system`, `customer`, `administrator`, `payment_provider` |
| `actor_user_id` | `uuid`        | yes  |         | Foreign key to `users`                                    |
| `reason`        | `text`        | yes  |         |                                                           |
| `created_at`    | `timestamptz` | no   | `now()` |                                                           |

Constraints:

- Primary key on `id`.
- Check `from_status` is distinct from `to_status`.
- Check both status values, when present, belong to the booking status list.
- Check `actor_type` is one of the four values above.
- Index on `(booking_id, created_at)`.

No `updated_at`. The application does not update or delete these rows.

## `appointment_reservations`

One capacity hold per booking.

| Column           | Type          | Null | Default | Notes                                      |
| ---------------- | ------------- | ---- | ------- | ------------------------------------------ |
| `id`             | `uuid`        | no   |         | Primary key                                |
| `workshop_id`    | `uuid`        | no   |         | Foreign key to `workshops`                 |
| `booking_id`     | `uuid`        | no   |         | Foreign key to `bookings`. Unique.         |
| `starts_at`      | `timestamptz` | no   |         |                                            |
| `ends_at`        | `timestamptz` | no   |         |                                            |
| `during`         | `tstzrange`   | no   |         | Generated stored `[starts_at, ends_at)`    |
| `status`         | `text`        | no   |         | `held`, `confirmed`, `released`, `expired` |
| `expires_at`     | `timestamptz` | yes  |         | Required only while `held`                 |
| `capacity_units` | `smallint`    | no   | `1`     | Must equal 1 in the MVP                    |
| `created_at`     | `timestamptz` | no   | `now()` |                                            |
| `updated_at`     | `timestamptz` | no   | `now()` |                                            |

Constraints:

- Primary key on `id`.
- Unique on `booking_id`.
- Check `ends_at > starts_at`.
- Check `status` in (`held`, `confirmed`, `released`, `expired`).
- Check `capacity_units = 1`.
- Check `held` has `expires_at` and every other status has `expires_at` null.
- GiST index on `during`.
- B-tree index on `(workshop_id, starts_at)`.

The capacity trigger described in [APPOINTMENT_CAPACITY.md](APPOINTMENT_CAPACITY.md) rejects an insert or update that would exceed workshop capacity.

## `payments`

One online or offline attempt.

| Column                | Type          | Null | Default | Notes                                                |
| --------------------- | ------------- | ---- | ------- | ---------------------------------------------------- |
| `id`                  | `uuid`        | no   |         | Primary key                                          |
| `booking_id`          | `uuid`        | no   |         | Foreign key to `bookings`                            |
| `method`              | `text`        | no   |         | `online` or `offline`                                |
| `offline_method`      | `text`        | yes  |         | Required when offline. Not a closed list.            |
| `status`              | `text`        | no   |         | `pending`, `succeeded`, `failed`, `cancelled`        |
| `amount_pence`        | `bigint`      | no   |         |                                                      |
| `currency`            | `char(3)`     | no   | `GBP`   |                                                      |
| `provider`            | `text`        | yes  |         | Required for online. Null for offline.               |
| `provider_reference`  | `text`        | yes  |         | Checkout Session or equivalent id. Null for offline. |
| `recorded_by_user_id` | `uuid`        | yes  |         | Set for offline rows                                 |
| `succeeded_at`        | `timestamptz` | yes  |         |                                                      |
| `failed_at`           | `timestamptz` | yes  |         |                                                      |
| `cancelled_at`        | `timestamptz` | yes  |         |                                                      |
| `created_at`          | `timestamptz` | no   | `now()` |                                                      |
| `updated_at`          | `timestamptz` | no   | `now()` |                                                      |

Constraints:

- Primary key on `id`.
- Check `method` in (`online`, `offline`).
- Check `status` in (`pending`, `succeeded`, `failed`, `cancelled`).
- Check `amount_pence > 0`.
- Check online rows have a provider, a null `offline_method`, and a null `recorded_by_user_id`.
- Check offline rows have a null provider, a null `provider_reference`, a non-empty `offline_method`, and a `recorded_by_user_id`.
- Check the timestamp matching `succeeded`, `failed`, or `cancelled` is set.
- Unique `(provider, provider_reference)` where `provider_reference` is not null.
- Unique `booking_id` where `status = succeeded`.
- Index on `(booking_id, created_at)`.

A succeeded online amount must equal `bookings.total_gross_pence`. The later migration enforces that with a constraint trigger. Offline succeeded amounts use the same equality rule for the MVP because payment is full upfront. A deposit would be a new decision.

No card-data columns exist.

## `payment_events`

| Column              | Type          | Null | Default | Notes                                           |
| ------------------- | ------------- | ---- | ------- | ----------------------------------------------- |
| `id`                | `uuid`        | no   |         | Primary key                                     |
| `payment_id`        | `uuid`        | yes  |         | Foreign key to `payments`. Null when unmatched. |
| `provider`          | `text`        | no   |         |                                                 |
| `provider_event_id` | `text`        | no   |         | Provider's event id                             |
| `event_type`        | `text`        | no   |         |                                                 |
| `occurred_at`       | `timestamptz` | no   |         | Provider event time                             |
| `received_at`       | `timestamptz` | no   | `now()` |                                                 |
| `payload`           | `jsonb`       | no   | `'{}'`  | Redacted. No card data.                         |
| `processing_status` | `text`        | no   |         | `pending`, `processed`, `ignored`, `failed`     |
| `processed_at`      | `timestamptz` | yes  |         |                                                 |
| `processing_note`   | `text`        | yes  |         |                                                 |

Constraints:

- Primary key on `id`.
- Unique `(provider, provider_event_id)`.
- Check `processing_status` in (`pending`, `processed`, `ignored`, `failed`).
- Index on `(payment_id, received_at)`.

Duplicate delivery conflicts on the unique event id and does not apply the event twice.

## `payment_exceptions`

| Column                | Type          | Null | Default | Notes                           |
| --------------------- | ------------- | ---- | ------- | ------------------------------- |
| `id`                  | `uuid`        | no   |         | Primary key                     |
| `booking_id`          | `uuid`        | yes  |         | Foreign key to `bookings`       |
| `payment_id`          | `uuid`        | yes  |         | Foreign key to `payments`       |
| `payment_event_id`    | `uuid`        | yes  |         | Foreign key to `payment_events` |
| `reason`              | `text`        | no   |         | See payment model               |
| `status`              | `text`        | no   | `open`  | `open` or `resolved`            |
| `resolution_note`     | `text`        | yes  |         | Required when resolved          |
| `resolved_by_user_id` | `uuid`        | yes  |         | Foreign key to `users`          |
| `created_at`          | `timestamptz` | no   | `now()` |                                 |
| `resolved_at`         | `timestamptz` | yes  |         |                                 |

Constraints:

- Primary key on `id`.
- Check `reason` in (`slot_unavailable_after_payment`, `unmatched_provider_event`, `duplicate_succeeded_payment`, `amount_mismatch`, `provider_event_conflict`, `paid_booking_cancelled`).
- Check `status` in (`open`, `resolved`).
- Check `resolved` has `resolution_note`, `resolved_by_user_id`, and `resolved_at`.
- Check `open` has those three null.
- Index on `(status, created_at)`.

Resolving a row does not create a refund.

## `audit_logs`

Append-only administrative actions.

| Column          | Type          | Null | Default | Notes                                                |
| --------------- | ------------- | ---- | ------- | ---------------------------------------------------- |
| `id`            | `uuid`        | no   |         | Primary key                                          |
| `occurred_at`   | `timestamptz` | no   | `now()` |                                                      |
| `actor_user_id` | `uuid`        | yes  |         | Foreign key to `users`                               |
| `actor_type`    | `text`        | no   |         | `administrator` or `system`                          |
| `action`        | `text`        | no   |         | For example `workshop_service.price_changed`         |
| `entity_type`   | `text`        | no   |         | Table name                                           |
| `entity_id`     | `uuid`        | no   |         | Target row                                           |
| `workshop_id`   | `uuid`        | yes  |         | Foreign key to `workshops`                           |
| `metadata`      | `jsonb`       | no   | `'{}'`  | Before/after configuration. No secrets or card data. |

Constraints: primary key; check `actor_type` in (`administrator`, `system`); indexes on `(entity_type, entity_id, occurred_at)` and `(workshop_id, occurred_at)`.

No `updated_at`. The application does not update or delete audit rows.
