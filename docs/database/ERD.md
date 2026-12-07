# Entity relationship diagram

Status: proposed for review (Milestone 2.1).

The diagram shows the recommended MVP tables. Column definitions, constraints, and indexes are in [DATA_DICTIONARY.md](DATA_DICTIONARY.md).

```mermaid
erDiagram
  users ||--o{ sessions : "has"
  users |o--o| customers : "optional profile"
  customers ||--o{ vehicles : "owns"
  customers ||--o{ bookings : "places"
  vehicles ||--o{ bookings : "is booked on"
  workshops ||--o{ workshop_hours : "opens"
  workshops ||--o{ workshop_closures : "closes"
  workshops ||--o{ workshop_services : "offers"
  service_categories ||--o{ services : "groups"
  services ||--o{ workshop_services : "priced at"
  workshops ||--o{ bookings : "receives"
  users |o--o{ bookings : "created by admin"
  bookings ||--|{ booking_items : "snapshots"
  services ||--o{ booking_items : "referenced by"
  workshop_services ||--o{ booking_items : "priced from"
  bookings ||--|{ booking_status_history : "records"
  users |o--o{ booking_status_history : "acts in"
  bookings ||--|| appointment_reservations : "holds capacity"
  workshops ||--o{ appointment_reservations : "schedules"
  bookings ||--o{ payments : "attempts"
  users |o--o{ payments : "records offline"
  payments |o--o{ payment_events : "receives"
  payments |o--o{ payment_exceptions : "may raise"
  bookings |o--o{ payment_exceptions : "may raise"
  users |o--o{ audit_logs : "performs"
  workshops |o--o{ audit_logs : "scopes"

  users {
    uuid id PK
    text role
    text status
    text email
    text password_hash
    timestamptz anonymised_at
  }

  sessions {
    uuid id PK
    uuid user_id FK
    text token_hash
    timestamptz expires_at
    timestamptz revoked_at
  }

  customers {
    uuid id PK
    uuid user_id FK
    text given_name
    text family_name
    text email
    text phone
    timestamptz anonymised_at
  }

  vehicles {
    uuid id PK
    uuid customer_id FK
    text registration_number
    timestamptz anonymised_at
  }

  workshops {
    uuid id PK
    text slug
    text timezone
    int concurrent_vehicle_capacity
    int appointment_interval_minutes
    int reservation_hold_minutes
    boolean is_active
  }

  service_categories {
    uuid id PK
    text slug
    boolean is_active
  }

  services {
    uuid id PK
    uuid category_id FK
    text slug
    boolean is_active
  }

  workshop_services {
    uuid id PK
    uuid workshop_id FK
    uuid service_id FK
    int duration_minutes
    bigint gross_price_pence
    int vat_rate_bps
    boolean is_enabled
  }

  workshop_hours {
    uuid id PK
    uuid workshop_id FK
    smallint iso_weekday
    boolean is_closed
    time opens_at
    time closes_at
  }

  workshop_closures {
    uuid id PK
    uuid workshop_id FK
    date starts_on
    date ends_on
  }

  bookings {
    uuid id PK
    text public_reference
    uuid workshop_id FK
    uuid customer_id FK
    uuid vehicle_id FK
    uuid created_by_user_id FK
    text status
    text source
    bigint total_gross_pence
    char currency
  }

  booking_items {
    uuid id PK
    uuid booking_id FK
    uuid service_id FK
    uuid workshop_service_id FK
    int duration_minutes
    bigint gross_pence
    bigint net_pence
    bigint vat_pence
    int vat_rate_bps
  }

  booking_status_history {
    uuid id PK
    uuid booking_id FK
    text from_status
    text to_status
    text actor_type
    uuid actor_user_id FK
  }

  appointment_reservations {
    uuid id PK
    uuid workshop_id FK
    uuid booking_id FK
    timestamptz starts_at
    timestamptz ends_at
    text status
    timestamptz expires_at
    smallint capacity_units
  }

  payments {
    uuid id PK
    uuid booking_id FK
    text method
    text status
    bigint amount_pence
    text provider
    text provider_reference
    uuid recorded_by_user_id FK
  }

  payment_events {
    uuid id PK
    uuid payment_id FK
    text provider
    text provider_event_id
    text event_type
    text processing_status
  }

  payment_exceptions {
    uuid id PK
    uuid booking_id FK
    uuid payment_id FK
    uuid payment_event_id FK
    text reason
    text status
  }

  audit_logs {
    uuid id PK
    uuid actor_user_id FK
    text action
    text entity_type
    uuid entity_id
    uuid workshop_id FK
  }
```

## Relationship notes

- A customer has at most one user, and a user has at most one customer. Guest customers have no user.
- A booking has one reservation. Both rows are created in the same transaction.
- A booking has one or more line snapshots.
- A booking has many payment attempts and at most one attempt with status `succeeded`.
- A provider event may arrive before it can be matched, so `payment_events.payment_id` is nullable.
- `created_by_user_id` is set for administrator-created bookings and null for online checkout.
- Catalogue, configuration, and financial rows restrict parent deletion. Session rows are removed with their user.
