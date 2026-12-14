# Software Design, Diagrams & Data Dictionary (Reworked Model)

All diagrams correspond directly to the implemented **ParkEase** backend (`server/prisma/schema.prisma`, `server/src/`) and frontend (`client/src/`).

---

## 1. DFD Level 0 (Context Diagram)

```mermaid
flowchart LR
    Driver["Driver Portal (USER)"]
    Admin["Admin & Gate Control (ADMIN)"]
    System(("0.0 ParkEase\nSmart Underground Parking"))
    Cloud[("Supabase Cloud Sync\n(Optional Realtime)")]

    Driver -->|"Portal Login, Vehicles, Filter B1/B2,\n1–8h Booking, Arrival/Exit/Cancel"| System
    System -->|"Telemetry Strip, Underground Map,\nSmart QR+PIN+HSRP Ticket, .txt Receipt"| Driver

    Admin -->|"Verify Booking ID / Plate,\nOpen/Close Barrier, Block/Unblock Bays"| System
    System -->|"KPI Strip, Revenue Charts,\nGate Status, Live Audit Feed"| Admin

    System <-->|"Offline localStorage +\nPostgres Realtime Snapshot"| Cloud
```

---

## 2. DFD Level 1

```mermaid
flowchart TB
    Driver["Driver (USER)"]
    Admin["Gate Operator (ADMIN)"]

    P1(("1.0\nDual-Portal Auth\n& Blueprint Gate"))
    P2(("2.0\nFacility Telemetry\n& B1/B2 Map"))
    P3(("3.0\nConflict-Free\nBooking & ₹ INR"))
    P4(("4.0\nSmart QR + PIN +\nReceipt Engine"))
    P5(("5.0\nGate Terminal &\nMaintenance"))
    P6(("6.0\nHybrid Local +\nSupabase Sync"))

    DB[("SQLite + Prisma ORM\n(users, vehicles, zones, slots, bookings, logs)")]

    Driver <--> P1
    Admin <--> P1
    P1 <--> DB

    Driver --> P2
    P2 <--> DB

    Driver -->|"Bay + Plate + 1–8h"| P3
    P3 <--> DB

    P3 --> P4
    Driver -->|"Simulate Scan / .txt / Exit"| P4
    P4 <--> DB

    Admin -->|"ID / Plate Lookup & Block Bay"| P5
    P5 <--> DB

    P2 --> P6
    P5 --> P6
```

---

## 3. DFD Level 2 – Booking & Pass Lifecycle

```mermaid
flowchart TB
    Driver["Driver"]
    Scheduler["60s Expiry Job"]

    B1(("3.1\nCheck Bay Status &\nPlate Compatibility"))
    B2(("3.2\nPrevent Slot Overlap &\nDuplicate Active Plate"))
    B3(("3.3\nCompute ₹ INR Total &\nDeterministic 4-Digit PIN"))
    B4(("3.4\nDriver Check-In / Exit\n& Bay Release"))
    B5(("3.5\n15-Min Grace\nAuto-Expiry"))

    Slots[("parking_slots")]
    Bookings[("bookings")]
    Logs[("parking_logs")]

    Driver --> B1 --> B2 --> B3
    B1 <--> Slots
    B2 <--> Bookings
    B3 -->|"CONFIRMED + qrCodeData"| Bookings
    B3 -->|"CREATED log"| Logs
    B3 -->|"Sync RESERVED"| Slots

    Driver -->|"Simulate Arrival / Exit / Cancel"| B4
    B4 <--> Bookings
    B4 --> Slots
    B4 --> Logs

    Scheduler --> B5
    B5 <--> Bookings
    B5 --> Slots
    B5 --> Logs
```

---

## 4. UML Sequence Diagram – Conflict-Free Booking & Smart Ticket

```mermaid
sequenceDiagram
    actor Driver
    participant UI as BookingPage (React)
    participant API as Express /api/bookings
    participant Tx as BookingService ($transaction)
    participant DB as SQLite (Prisma)

    Driver->>UI: Choose Vehicle, Level B1/B2 Bay, Duration (1–8h)
    UI->>UI: Preview dynamic ₹ hourlyRate × durationHours
    UI->>API: POST /api/bookings (sessionStorage JWT)
    API->>Tx: createBooking(...)
    Tx->>DB: Check slot != MAINTENANCE & vehicleType matches
    Tx->>DB: Check slot overlap & duplicate active/overlapping plate
    alt Duplicate plate or bay conflict
        DB-->>Tx: Conflict found
        Tx-->>UI: 409 Conflict error toast
    else Clear
        Tx->>Tx: Compute deterministic 4-digit PIN & ₹ totalAmount
        Tx->>DB: Insert Booking (CONFIRMED) + ParkingLog (CREATED)
        Tx->>DB: Sync bay status -> RESERVED
        Tx-->>UI: 201 Created + Booking + QR payload
        UI-->>Driver: Render SmartTicketPass (QR, PIN, HSRP, Scan Sweep, .txt)
    end
```

---

## 5. UML Sequence Diagram – Gate Terminal Verification & Bay Maintenance

```mermaid
sequenceDiagram
    actor Admin as Gate Operator
    participant Terminal as AdminQrVerifyPage / AdminSlotsPage
    participant API as Express /api/admin
    participant DB as SQLite (Prisma)

    Admin->>Terminal: Enter Booking ID (PK-8492) or Plate (or click pill)
    Terminal->>API: GET /api/admin/bookings/verify/:code
    API->>DB: Search bookingCode OR vehicle.registrationNumber
    DB-->>Terminal: Pass + HSRP Plate + PIN + ₹ Total
    Admin->>Terminal: Click "Open Barrier (Check-IN)"
    Terminal->>API: PUT /api/admin/bookings/:id/check-in
    API->>DB: Booking -> ACTIVE, Slot -> OCCUPIED, Log CHECKED_IN
    Admin->>Terminal: Later click "Complete Session (Check-OUT)"
    Terminal->>API: PUT /api/admin/bookings/:id/check-out
    API->>DB: Booking -> COMPLETED (PAID), Slot -> AVAILABLE, Log CHECKED_OUT
```

---

## 6. Hybrid Architecture Diagram

```mermaid
flowchart LR
    subgraph Client["React + Vite Client"]
        Canvas["BlueprintLoginCanvas +\nDual-Portal Gate (sessionStorage)"]
        Views["Driver Map (B1–B2), SmartTicketPass,\nGate Terminal, Bay Maintenance"]
        Sync["Hybrid Sync Layer\n(localStorage Fallback + @supabase/supabase-js)"]
    end

    subgraph Backend["Express + TypeScript Server"]
        Auth["JWT + RBAC + Rate Limit"]
        Engine["BookingService + 60s ExpiryService"]
        SQLite[("SQLite (dev.db) via Prisma")]
    end

    subgraph Cloud["Optional Free-Tier Cloud"]
        Supa[("Supabase PostgreSQL +\nRealtime Channel")]
    end

    Canvas --> Views
    Views -->|"REST + JWT"| Auth --> Engine --> SQLite
    Views --> Sync
    Sync <-->|"Realtime WebSocket / Upsert"| Supa
```

---

## 7. ER Diagram

```mermaid
erDiagram
    USER ||--o{ VEHICLE : owns
    USER ||--o{ BOOKING : places
    VEHICLE ||--o{ BOOKING : used_in
    PARKING_ZONE ||--o{ PARKING_SLOT : contains
    PARKING_SLOT ||--o{ BOOKING : assigned_to
    PARKING_SLOT ||--o{ PARKING_LOG : tracks
    BOOKING ||--o{ PARKING_LOG : logs

    PARKING_SLOT {
        string id PK
        string slotNumber UK
        string zoneId FK
        string wing
        int hourlyRate
        enum vehicleType
        enum slotCategory
        enum status
        int distanceFromEntrance
    }

    BOOKING {
        string id PK
        string bookingCode UK
        string entryPin
        string userId FK
        string vehicleId FK
        string slotId FK
        datetime startTime
        datetime endTime
        int durationHours
        int hourlyRate
        int totalAmount
        string paymentStatus
        enum status
        string qrCodeData
        datetime checkInTime
        datetime checkOutTime
    }

    PARKING_LOG {
        string id PK
        string bookingId FK
        string slotId FK
        string eventType
        datetime eventTime
        string notes
    }
```

---

## 8. Updated Data Dictionary Highlights

- `parking_slots.wing` (`String`): Wing section inside underground deck (`Main Deck`, `North Wing`, `EV Fast-Charging Hub`, `Compact Eco Zone`).
- `parking_slots.hourlyRate` (`Int`): Hourly tariff in `₹ INR` (`40`, `50`, `80`, `30`).
- `bookings.entryPin` (`String`): Deterministic 4-digit Gate Entry PIN derived from `bookingCode`.
- `bookings.durationHours` (`Int`): Reservation length (`1` to `8` hours).
- `bookings.hourlyRate` & `bookings.totalAmount` (`Int`): Snapshot rate and total payable in `₹ INR`.
- `bookings.paymentStatus` (`String`): `PENDING`, `PAID`, or `REFUNDED`.
- `parking_logs.slotId` (`String?`): Links bay maintenance block/unblock events (`MAINTENANCE_BLOCKED` / `MAINTENANCE_UNBLOCKED`) directly into the chronological Live Audit Feed.
