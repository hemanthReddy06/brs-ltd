# Booking lifecycle

Status: proposed for review (Milestone 2.1).

Booking status and payment status are independent. A confirmed manual booking may still have a pending offline payment. An online booking becomes confirmed only after a verified payment success is applied under the workshop lock.

`draft` is not stored. The API creates the booking, its lines, and its reservation in one transaction when the customer or administrator commits to a slot.

## Statuses

| Stored status     | Meaning                                                |
| ----------------- | ------------------------------------------------------ |
| `pending_payment` | Slot is held. Online payment is not yet verified.      |
| `confirmed`       | The appointment is held for the workshop.              |
| `expired`         | The unpaid hold lapsed and the slot was not reclaimed. |
| `cancelled`       | An administrator stopped the appointment.              |
| `completed`       | An administrator recorded that the work is done.       |

## State diagram

```mermaid
stateDiagram-v2
  [*] --> pending_payment: Online checkout reserves a slot
  [*] --> confirmed: Administrator books manually
  pending_payment --> confirmed: Verified payment and slot still available
  pending_payment --> expired: Hold lapses with no successful payment
  pending_payment --> cancelled: Administrator cancels
  expired --> confirmed: Verified payment reclaims a free slot
  confirmed --> completed: Administrator completes the work
  confirmed --> cancelled: Administrator cancels
  expired --> [*]
  cancelled --> [*]
  completed --> [*]
```

The `expired --> confirmed` edge is only the payment-reclaim path in [PAYMENT_MODEL.md](PAYMENT_MODEL.md). It is audited. It is not a general reopen.

## Allowed transitions

| From              | To                | Actor                                   | Trigger                                                                  | Reservation                                      | Payment                                                                       |
| ----------------- | ----------------- | --------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------ | ----------------------------------------------------------------------------- |
| —                 | `pending_payment` | Customer, through the API               | Online checkout                                                          | Insert `held` with `expires_at`                  | Insert online attempt `pending`                                               |
| —                 | `confirmed`       | Administrator                           | Manual booking                                                           | Insert `confirmed`, no expiry                    | Insert offline attempt `pending` or `succeeded`                               |
| `pending_payment` | `confirmed`       | System, after a verified provider event | Success event and capacity check passes                                  | `held` becomes `confirmed`, `expires_at` cleared | That attempt becomes `succeeded`                                              |
| `pending_payment` | `expired`         | System                                  | Hold lapsed, booking lock held, no succeeded payment                     | `held` becomes `expired`                         | Pending online attempts become `cancelled`                                    |
| `pending_payment` | `expired`         | System                                  | Verified payment arrived and the slot is no longer free                  | `expired`                                        | That attempt becomes `succeeded`. Exception `slot_unavailable_after_payment`. |
| `pending_payment` | `cancelled`       | Administrator                           | Admin cancel                                                             | `released`                                       | Pending attempts become `cancelled`                                           |
| `expired`         | `confirmed`       | System                                  | Success event arrives and the slot is still free under the workshop lock | `expired` becomes `confirmed`                    | Attempt becomes `succeeded`. History reason `payment_reclaimed_expired_hold`  |
| `confirmed`       | `completed`       | Administrator                           | Work finished                                                            | Stays `confirmed` as history                     | Unchanged                                                                     |
| `confirmed`       | `cancelled`       | Administrator                           | Admin cancel                                                             | `released`                                       | Succeeded payment stays succeeded. Open a payment exception. No refund row.   |

Every successful transition appends `booking_status_history` with `from_status`, `to_status`, `actor_type`, optional `actor_user_id`, and optional `reason`.

## Invalid transitions

- Any status to the same status.
- `pending_payment` to `completed`.
- `confirmed` back to `pending_payment`.
- `completed` to any other status.
- `cancelled` to any other status.
- `expired` to `cancelled`, `completed`, or `pending_payment`.
- `expired` to `confirmed` without a verified payment and a passing capacity check.
- A customer actor cancelling or completing a booking. Online cancellation is outside the MVP.

The API rejects invalid transitions. A later migration can also reject them with a trigger that reads the latest history row.

## Manual booking rule

An administrator may create a booking that is already `confirmed` while its offline payment is `pending`. The appointment counts toward capacity immediately. The payment row uses `method = offline`, has no Stripe provider, and does not invent a Stripe payment or event.

If the administrator has already taken the money, the same transaction may insert the offline payment as `succeeded`. The booking is still `confirmed` either way. Booking status does not flip when a pending offline payment is later marked succeeded.

Online bookings cannot use this rule. Their only path into `confirmed` is a verified provider success plus the capacity check.

## Reservation effects

| Booking status                                                      | Reservation status | Counts toward capacity         |
| ------------------------------------------------------------------- | ------------------ | ------------------------------ |
| `pending_payment` and `expires_at` in the future                    | `held`             | Yes                            |
| `pending_payment` and `expires_at` in the past, sweeper not yet run | `held`             | No                             |
| `confirmed` or `completed`                                          | `confirmed`        | Yes, for that historical range |
| `expired`                                                           | `expired`          | No                             |
| `cancelled`                                                         | `released`         | No                             |

A completed visit remains a confirmed reservation so the history of that day stays accurate. It stops affecting new bookings once its range is in the past.

## Audit

`booking_status_history` is the booking trail. Administrative edits to the workshop, catalogue, or an offline payment also write `audit_logs`. Customer checkout does not write an audit log beyond the status history and the payment event.
