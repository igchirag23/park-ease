# Problem Statement, Requirements & Ethical Considerations

## 1. Problem Statement

### Real-World Problem
In dense campus, hospital, and commercial underground parking facilities, drivers lose time circling multi-level decks while operators struggle with manual entry logs, unverified vehicles, revenue leakage, and blocked maintenance bays going unreported.

### Proposed Solution
**ParkEase** is a full-stack **Smart Digital Parking Slot Reservation and Management System** featuring a dual-portal architecture (`Driver Portal` and `Admin & Gate Control`), a 16-bay multi-level underground facility map (Level B1 & Level B2 with tiered ₹ INR tariffs), conflict-free reservation logic, deterministic Smart QR + NFC/FASTag passes with 4-digit Gate PINs and Indian HSRP badges, an Admin Gate Terminal with bay maintenance overrides and live audit feed, and a hybrid `localStorage` + Supabase Realtime cloud persistence layer.

### Objectives
1. Separate driver self-service and gate operator workflows via a Dual-Portal Sign-In Gate with `sessionStorage` persistence.
2. Provide real-time telemetry across 16 underground bays (Available, Reserved/Parked, and ₹ INR Session Revenue).
3. Enforce conflict-free reservations preventing bay overlaps and duplicate active bookings for the same license plate across 1–8 hour durations.
4. Issue deterministic QR + PIN + HSRP passes with interactive gate-scan simulation and `.txt` receipt export.
5. Enable hybrid offline-first persistence with optional zero-cost Supabase PostgreSQL + Realtime cross-device sync.

---

## 2. Main System Functional Requirements (A–F)

| Code | Subsystem | Requirement Summary |
| :--- | :--- | :--- |
| **FR-A1** | Dual-Portal Sign-In Gate | Separates Driver Portal (`driver`) and Admin & Gate Control (`admin`) workspaces with `sessionStorage` session persistence and one-click credential autofill. |
| **FR-A2** | Blueprint Login Canvas | Cursor-reactive glowing blueprint grid with snapped cell highlights and subtle foreground parallax. |
| **FR-B1** | Live Occupancy Strip | Real-time telemetry tracking Total Bays (`16`), Available Now, Reserved / Parked counts, active pass counts, and Session Revenue (`₹ INR`). |
| **FR-C1** | Multi-Level Underground Map | Visualizes Level B1 (Main Deck ₹40/hr, North Wing ₹50/hr) and Level B2 (EV Fast-Charging Hub ₹80/hr, Compact Eco Zone ₹30/hr). |
| **FR-C2** | Smart Category Filters | Instant filtering by `All Slots`, `Available Only`, `EV Charging`, and `Compact`. |
| **FR-C3** | Conflict-Free Booking Engine | Prevents overlapping slot bookings and duplicate active bookings for the same license plate; computes `₹ hourlyRate × durationHours` (1–8h). |
| **FR-D1** | Smart QR + NFC/FASTag Ticket | Generates SVG QR matrix, deterministic 4-digit Gate Entry PIN, HSRP license plate badge, and interactive `Simulate Gate Scan` laser sweep. |
| **FR-D2** | Export & Pass Controls | One-click clipboard copy, Blob API `.txt` receipt download, simulate arrival check-in, exit/pay, and cancellation releasing the bay. |
| **FR-E1** | Gate Terminal Verification | Look up Booking ID (e.g., `PK-8492`) or License Plate (with quick-select active pass pills) to trigger `Check-IN` or `Check-OUT`. |
| **FR-E2** | Maintenance & Audit Feed | Tabular bay inventory with `Block Bay` / `Unblock Bay` overrides and chronological Live Audit Feed (`ParkingLog`). |
| **FR-F1** | Hybrid Cloud Sync | Persists offline fallback cache in `localStorage` and syncs across devices via Supabase PostgreSQL + Realtime when configured. |

---

## 3. Non-Functional Requirements

- **Security**: `bcryptjs` password hashing, JWT authentication, role-based access control (`USER` vs `ADMIN`), Zod input validation, login rate limiting, and `sessionStorage` portal isolation.
- **Reliability**: Prisma `$transaction` atomic checks prevent race-condition bookings; 60s background job expires unclaimed reservations >15 minutes past start time without affecting `ACTIVE` sessions.
- **Usability**: Responsive dark-navy + slate UI, HSRP plate visuals, instant category pills, and zero-setup offline fallback.
- **Portability**: Runs locally without XAMPP or paid APIs, with optional free-tier Vercel/Render/Supabase deployment support.

---

## 4. Ethical Considerations

| Ethical Area | Risk | Mitigation in ParkEase |
| :--- | :--- | :--- |
| **Vehicle Plate & Driver Privacy** | Exposing personal driver phone/email on public slot maps | Public `/api/zones` and `/api/slots` omit driver details; `/api/bookings/:id` enforces strict owner or admin authorization. |
| **Fair Pricing & Transparency** | Hidden charges or unclear hourly rates | Every bay displays its exact `₹/hr` rate (`₹30–₹80/hr`), duration multiplier (1–8h), and total `₹ INR` before confirmation. |
| **Fair Bay Allocation** | One vehicle hoarding multiple bays simultaneously | Backend rejects duplicate active/overlapping reservations for the same license plate (`registrationNumber`) and expires unclaimed bookings after 15 minutes. |
| **Accessibility** | Neglecting accessible bays or mobile drivers | Level B1 North Wing includes dedicated `ACCESSIBLE` bay `B1-05` (`10m` from ramp); UI is responsive down to mobile screens. |
| **Accountability** | Untracked gate overrides or manual maintenance locks | All bookings, gate barrier opens, check-outs, cancellations, and bay maintenance locks write immutable records to the Live Audit Feed (`parking_logs`). |
