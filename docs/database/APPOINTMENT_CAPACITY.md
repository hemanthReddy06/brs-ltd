# Appointment capacity

Status: proposed for review (Milestone 2.1).

PostgreSQL decides whether a slot is free. The API performs that decision inside one database transaction. The customer and admin applications display the result. They do not calculate a final yes or no.

No Redis lock, queue, or external scheduler is part of this design.

## What consumes capacity

A workshop has `concurrent_vehicle_capacity`. Each reservation has `capacity_units = 1`. The occupied interval is `tstzrange(starts_at, ends_at, '[)')`: the start is included and the end is excluded, so a visit that ends at 11:00 does not block a visit that starts at 11:00.

A reservation counts when:

- `status = confirmed`, or
- `status = held` and `expires_at > clock_timestamp()`.

`released` and `expired` reservations do not count. A held row whose expiry has passed does not count even if a sweeper has not yet changed its status. Capacity correctness does not depend on that sweeper running on time.

The provisional duration rule is the sum of the booking line duration snapshots. `ends_at` is that sum after `starts_at`. This rule is not confirmed. See [OPEN_DECISIONS.md](OPEN_DECISIONS.md). The stored `ends_at` is what capacity uses, so a later change to the sum-versus-maximum rule does not rewrite old visits.

New slots must:

- Fall on the workshop interval grid, measured in `workshops.timezone` from that day's `opens_at`.
- Lie entirely inside that day's open interval.
- Not intersect a `workshop_closures` date for that workshop.
- Stay on one local calendar day.

Those checks use the workshop time zone, so Europe/London daylight-saving changes are handled by PostgreSQL timezone conversion rather than by storing a fixed offset. Local times that do not exist when the clocks move forward are not offered. An ambiguous local time when the clocks move back is stored as the first offset PostgreSQL assigns for that zone, and the resulting UTC range is what capacity compares. Existing rows keep their UTC instants if the interval setting later changes.

Interval, capacity, and hold length have no numeric defaults in the schema.

## Approaches considered

| Approach                                                         | Why it was not chosen for the MVP                                                                          |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Pre-generated slot rows                                          | The rows go stale when hours, interval, or duration change, and they duplicate the calendar.               |
| Count overlapping rows with no lock                              | Two transactions can both count spare capacity and both insert.                                            |
| `SERIALIZABLE` isolation alone                                   | A correct retry loop works, and it is harder to test than an explicit lock. It was not selected.           |
| One exclusion constraint on the time range                       | This expresses "no overlaps", which is capacity 1. It does not express a count of N.                       |
| Assign each visit to a numbered bay and exclude overlaps per bay | This is sound for named bays. The MVP capacity is a shared vehicle count, so the extra table is premature. |
| Store one occupancy row per minute                               | High write volume with no extra business meaning.                                                          |

## Selected approach

Use `READ COMMITTED` and one transaction-scoped advisory lock per workshop, plus a trigger that repeats the same check.

The lock key is the workshop id. `pg_advisory_xact_lock` is re-entrant in the transaction, so the booking function and the trigger can both take it. The lock is released at commit or rollback. Unrelated workshop edits are not blocked by a row lock on `workshops`, though the capacity check reads the current capacity value inside the same critical section.

The only supported way to insert or move a reservation is this critical section:

1. Take the workshop advisory lock.
2. Read `concurrent_vehicle_capacity`, hours, interval, closures, and the enabled `workshop_services` rows.
3. Reject client-supplied prices, VAT, and availability.
4. Build `starts_at` and `ends_at` in UTC.
5. Sum `capacity_units` of other counting reservations whose range overlaps the candidate.
6. Insert or update the reservation only when that sum plus the candidate's unit is less than or equal to capacity.
7. Write the booking, snapshots, and status history in the same transaction.

The overlap query is:

```sql
SELECT coalesce(sum(capacity_units), 0)
FROM appointment_reservations
WHERE workshop_id = $workshop_id
  AND during && tstzrange($starts_at, $ends_at, '[)')
  AND id IS DISTINCT FROM $reservation_id
  AND (
    status = 'confirmed'
    OR (status = 'held' AND expires_at > clock_timestamp())
  );
```

`clock_timestamp()` is used so expiry is judged at the statement, not at the start of a longer transaction.

A `BEFORE INSERT OR UPDATE` trigger on `appointment_reservations` takes the same lock and raises if the count would exceed capacity. A second code path then fails closed instead of oversubscribing. A GiST index on `during` supports the overlap test.

## Reservation state

```mermaid
stateDiagram-v2
  [*] --> held: Online checkout
  [*] --> confirmed: Manual booking
  held --> confirmed: Payment confirmed and capacity re-check passes
  held --> expired: Unpaid hold lapses
  held --> released: Administrator cancels
  expired --> confirmed: Paid reclaim finds the slot free
  confirmed --> released: Administrator cancels
```

`completed` bookings do not change the reservation. Cancellation releases it.

## Expiry

The hold stops counting at `expires_at`. A later maintenance statement may set the reservation to `expired` and the booking to `expired`. That statement takes the workshop lock and the booking row lock. It runs only when the booking is `pending_payment` and no payment for it is `succeeded`. If a payment transaction has already confirmed the booking, or has already expired it because the slot was taken, the sweeper leaves it alone.

When the sweeper expires a booking, it marks still-pending online attempts `cancelled`. That does not create a Stripe object. A later verified success for that same attempt may still move it from `cancelled` to `succeeded` and then run the reclaim check.

## Manual bookings

Administrator bookings call the same critical section. The reservation is inserted as `confirmed` with no `expires_at`, so it counts immediately. The manual path does not skip the overlap check, the closure check, or the opening-hours check.

## Capacity changes

Lowering `concurrent_vehicle_capacity` does not update or cancel existing reservations. The new limit applies to the next insert or move. If current overlaps already exceed the new number, those visits remain and further overlaps are rejected.

Raising capacity only makes later checks succeed more often. It does not move existing appointments.

Changing the interval does not move existing `starts_at` values. New bookings use the new grid.

## Transaction boundaries

| Operation                | Locks                                       | Writes                                                                                   |
| ------------------------ | ------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Online reserve           | Workshop advisory lock                      | Booking `pending_payment`, lines, history, reservation `held`, online payment `pending`  |
| Expire hold              | Workshop advisory lock and booking row lock | Reservation `expired`, booking `expired`, history, pending attempts `cancelled`          |
| Apply verified payment   | Workshop advisory lock and booking row lock | Payment, reservation, booking, history, and maybe a payment exception                    |
| Manual booking           | Workshop advisory lock                      | Booking `confirmed`, lines, history, reservation `confirmed`, offline payment, audit log |
| Change capacity or hours | None for existing visits                    | Workshop or hours row, plus an audit log                                                 |

Availability reads for the calendar can run without the advisory lock. They are a display. The reserve transaction is the authority and may still reject a slot that looked free.
