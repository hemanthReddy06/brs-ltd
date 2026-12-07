# Payment model

Status: proposed for review (Milestone 2.1).

Payments are provider-independent rows. Stripe Checkout is the first online provider. Offline payments are the same table with `method = offline` and no provider identifiers. An offline payment never inserts a Stripe payment, Checkout Session, or webhook event.

Card numbers, CVV, expiry, and raw card payloads are not stored. A Stripe customer id or Checkout Session id may be stored as `provider_reference`. Event `jsonb` is retained only after card fields have been removed.

Booking status rules are in [BOOKING_LIFECYCLE.md](BOOKING_LIFECYCLE.md). Money invariants are in [DATABASE_DESIGN.md](DATABASE_DESIGN.md).

## Records

| Table                | Role                                                             |
| -------------------- | ---------------------------------------------------------------- |
| `bookings`           | Commercial total that a successful online payment must match     |
| `payments`           | One attempt: online or offline                                   |
| `payment_events`     | One provider delivery, unique on `(provider, provider_event_id)` |
| `payment_exceptions` | A payment that needs a person to decide                          |

A booking has many attempts. A partial unique index allows only one `payments` row per booking with `status = succeeded`.

Online checkout creates a `pending` attempt and stores the Checkout Session id. The browser return URL is not proof of payment. Only a signature-verified event, processed inside the API, can mark an online attempt `succeeded`.

## Payment state

```mermaid
stateDiagram-v2
  [*] --> pending: Attempt created
  pending --> succeeded: Verified success, or administrator records offline receipt
  pending --> failed: Verified failure
  pending --> cancelled: Checkout abandoned, or administrator voids an offline attempt
  failed --> succeeded: A later verified success for the same attempt
  cancelled --> succeeded: A later verified success for the same attempt
  succeeded --> [*]
```

`succeeded` does not move to `failed` or `cancelled`. A contradictory later event is stored and, when it disagrees with the succeeded row, opens a payment exception. The payment stays succeeded.

A new checkout after a failure or cancellation is a new `payments` row.

Offline attempts may be inserted as `pending` or `succeeded`. An administrator moves `pending` to `succeeded` when the money is received, or to `cancelled` when it will not be collected. That update does not change a confirmed booking back to `pending_payment`.

## Idempotency and order

The unique `(provider, provider_event_id)` constraint makes a duplicate delivery a no-op. The API inserts the event first. A conflict means the event was already accepted. The API still returns success to the provider so the provider stops retrying.

Events are applied by type against the current payment status, not by arrival order:

- A success event can move `pending`, `failed`, or `cancelled` to `succeeded`, then runs the slot check below.
- A failure event can move `pending` to `failed`.
- A failure or cancellation event for an already succeeded payment is stored and does not downgrade it.
- An unmatched event is stored with `payment_id` null and `processing_status = failed`, and opens a payment exception.

Amount, currency, and booking id from the event must match the attempt and `bookings.total_gross_pence`. A mismatch does not confirm the booking. It opens a payment exception with reason `amount_mismatch`.

## Late success after the hold expires

This race is expected: the customer pays, the hold's `expires_at` passes, and the webhook arrives afterwards. Another booking may already have taken the capacity.

The webhook transaction:

1. Inserts `payment_events` idempotently.
2. Locks the booking row and the workshop advisory lock from [APPOINTMENT_CAPACITY.md](APPOINTMENT_CAPACITY.md).
3. Re-reads the booking, reservation, and payment.
4. Verifies the amount and currency.
5. Applies one of the outcomes below.

| Slot check under the lock                                                            | Booking     | Reservation                 | Payment                                                       | Exception                                       |
| ------------------------------------------------------------------------------------ | ----------- | --------------------------- | ------------------------------------------------------------- | ----------------------------------------------- |
| This hold is still active, or it no longer counts but the overlap sum still has room | `confirmed` | `confirmed`, expiry cleared | `succeeded`                                                   | None                                            |
| Confirming this range would exceed capacity                                          | `expired`   | `expired`                   | `succeeded`                                                   | `slot_unavailable_after_payment`                |
| Booking is already `confirmed` for this payment                                      | Unchanged   | Unchanged                   | Stays `succeeded`                                             | None. Duplicate success is an idempotent no-op. |
| A second attempt would become the second succeeded row                               | Unchanged   | Unchanged                   | The extra success is not inserted as a second `succeeded` row | `duplicate_succeeded_payment`                   |

The capacity trigger rejects an update that would overlap beyond the workshop limit. The payment transaction treats that rejection as the slot-unavailable outcome. It does not allocate a second vehicle into a full workshop.

No refund row is written. The succeeded payment remains the financial record that money was taken. An administrator resolves the open exception by rebooking into a free slot or by refunding outside this MVP. The resolution note is stored on the exception. The design does not choose a refund policy.

## Online confirmation rule

An online booking moves to `confirmed` only in the transaction above, and only when the slot check passes. The Checkout success page cannot write that status.

## Offline rule

`method = offline` requires a null provider and a null provider reference. `offline_method` is required text. The allowed words are not constrained yet. Cash, bank transfer, and card terminal are examples, not a confirmed list.

Recording the offline row writes `audit_logs` and sets `recorded_by_user_id`.

## Reconciliation

`payment_exceptions.status` is `open` or `resolved`. Resolution stores a note, `resolved_by_user_id`, and `resolved_at`. Resolving an exception does not by itself move money or create a Stripe refund.

Reasons used by this design:

| Reason                           | When                                                              |
| -------------------------------- | ----------------------------------------------------------------- |
| `slot_unavailable_after_payment` | Money taken, appointment not available                            |
| `unmatched_provider_event`       | Event id stored, no local attempt matched                         |
| `duplicate_succeeded_payment`    | A second success for a booking that already succeeded             |
| `amount_mismatch`                | Provider amount or currency differs from the booking total        |
| `provider_event_conflict`        | An event contradicts a succeeded payment                          |
| `paid_booking_cancelled`         | An administrator cancelled a booking that has a succeeded payment |

## Future refunds

A later `refunds` table can reference `payments.id` without replacing the original succeeded payment. Adding it is a new migration. Cancellation in the MVP does not pretend that a refund has happened.
