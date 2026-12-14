# Agile Process Model & Project Planning (Reworked Model)

## 1. Software Process Model: Agile (Iterative Scrum Model)

### Why Agile Fits ParkEase
ParkEase integrates real-time telemetry, interactive underground deck maps, dynamic ₹ INR pricing, deterministic QR/FASTag ticket generation, gate verification, and hybrid cloud synchronization. An **Agile iterative model** allows each functional subsystem (**A through F**) to be delivered as a testable vertical slice, demonstrated during sprint reviews, and refined immediately based on stakeholder feedback.

### Core Agile Ceremonies
- **Sprint Planning**: Decompose Main System Features (A–F) into weekly sprint backlogs with clear Definition of Done (DoD).
- **Daily / Bi-Daily Syncs**: Resolve API schema, pricing rule, or UI state mismatches early.
- **Sprint Review**: Live interactive walkthrough using the one-click presentation autofill on the Dual-Portal Sign-In Gate.
- **Sprint Retrospective**: Improve performance, error handling, and offline resilience after each increment.

---

## 2. Sprint-to-Feature Mapping (4-Week Agile Plan)

| Sprint | Duration | System Features Delivered | Key Deliverables |
| :--- | :--- | :--- | :--- |
| **Sprint 1** | Week 1 | **A. Role-Based Auth & Portal Separation** + **B. Real-Time Telemetry** | Dual-Portal Sign-In Gate (`driver` / `admin`), `sessionStorage` persistence, one-click presentation autofill, cursor-reactive Interactive Blueprint Login Canvas, Live Occupancy Strip (Total Bays = 16, Available, Reserved/Parked, Session Revenue ₹ INR) |
| **Sprint 2** | Week 2 | **C. Driver Booking & Interactive Facility Map** | Multi-Level Underground Map (Level B1 Main Deck ₹40/hr & North Wing ₹50/hr; Level B2 EV Fast-Charging Hub ₹80/hr & Compact Eco Zone ₹30/hr), Smart Category Filters, Conflict-free booking engine (1–8h dynamic ₹ INR pricing, duplicate plate prevention) |
| **Sprint 3** | Week 3 | **D. Smart Digital Entry Pass & Receipt Engine** | Deterministic SVG QR matrix + NFC/FASTag Ticket, 4-digit Gate Entry PIN, Indian HSRP license plate badge, Simulate Gate Scan laser sweep animation, clipboard copy, Blob API `.txt` receipt export, Driver Arrival/Exit/Cancel controls |
| **Sprint 4** | Week 4 | **E. Admin & Gate Operator Console** + **F. Hybrid Cloud Sync** | Gate Terminal lookup by Booking ID (`PK-8492`) or License Plate with quick-select pills, Check-IN/Check-OUT barrier controls, Bay Inventory & Maintenance Block/Unblock overrides, Live Audit Feed, `localStorage` + Supabase PostgreSQL Realtime Sync modal & full QA |

---

## 3. Work Breakdown Structure (WBS)

- **1.0 Portal & Auth Engineering (Feature A)**
  - 1.1 `BlueprintLoginCanvas` cursor-reactive grid + snapped cell highlights + parallax
  - 1.2 Dual-Portal switcher (`driver` vs `admin`), `sessionStorage` auth context, one-click autofill
- **2.0 Telemetry & Underground Map (Features B & C)**
  - 2.1 Prisma schema & 16-bay Level B1/B2 seed (`₹30–₹80/hr` tariffs)
  - 2.2 Live Occupancy Strip (`/api/zones/telemetry`)
  - 2.3 Category filters (`All Slots`, `Available Only`, `EV Charging`, `Compact`) & 1–8h conflict-free reservation engine
- **3.0 Smart Ticket & Receipt Engine (Feature D)**
  - 3.1 Deterministic 4-digit PIN generator + SVG QR + Indian HSRP plate badge
  - 3.2 Interactive `Simulate Gate Scan` laser sweep + Clipboard Copy + Blob `.txt` Receipt
  - 3.3 Driver Pass Management (Simulate Arrival, Exit/Pay, Cancel)
- **4.0 Gate Operator Console & Cloud Sync (Features E & F)**
  - 4.1 Gate Terminal lookup (Booking ID / License Plate + quick-select pills)
  - 4.2 Tabular bay monitor + Block/Unblock maintenance overrides + Live Audit Feed
  - 4.3 Hybrid `localStorage` offline fallback + Supabase PostgreSQL Realtime sync modal

---

## 4. Team Task Allocation (4-Member Team)

| Member | Role | Assigned Subsystems |
| :--- | :--- | :--- |
| **Member 1** | Backend & Database Architect | Prisma schema, 16-bay Level B1/B2 seed, transactional conflict/plate checks, ₹ INR pricing & 15-min expiry job |
| **Member 2** | API, Security & Cloud Sync Lead | Dual-portal JWT/`sessionStorage` auth, Gate verification endpoints, maintenance audit logs, Supabase Realtime hybrid sync |
| **Member 3** | Frontend & UI/UX Engineer | Blueprint Login Canvas, Underground Map, HSRP Badge, QR Laser Sweep Ticket, `.txt` Blob export, Recharts KPIs |
| **Member 4** | QA Engineer & CCA Documentation | Integration test suite (`api.test.ts`), test case matrix, DFD/UML/ER Mermaid diagrams, Agile project plan |

---

## 5. Agile Gantt Chart

```mermaid
gantt
    title ParkEase Reworked Agile Model (4-Week Sprints)
    dateFormat  YYYY-MM-DD
    section Sprint 1 - Auth & Telemetry
    Dual-Portal Gate & Blueprint Canvas :s1a, 2026-11-16, 4d
    16-Bay B1/B2 Schema & Telemetry Strip :s1b, 2026-11-16, 5d
    section Sprint 2 - Map & Booking
    Level B1/B2 Map & Category Filters  :s2a, 2026-11-23, 4d
    Conflict-Free Engine & INR Pricing  :s2b, 2026-11-24, 4d
    section Sprint 3 - Smart Pass Engine
    QR + PIN + HSRP + Laser Sweep UI    :s3a, 2026-11-30, 4d
    Blob Receipt & Driver Check-In/Exit :s3b, 2026-12-01, 3d
    section Sprint 4 - Gate Console & Cloud
    Gate Terminal & Bay Maintenance     :s4a, 2026-12-07, 4d
    Hybrid Supabase Sync & Full QA      :s4b, 2026-12-08, 5d
```

---

## 6. Risk Register

| Risk ID | Risk Description | Likelihood | Impact | Mitigation Strategy |
| :--- | :--- | :--- | :--- | :--- |
| **R-01** | Concurrent booking race or duplicate active booking for same plate | Medium | High | Atomic Prisma `$transaction` validating both bay time overlap and active license plate conflicts. |
| **R-02** | Cloud database unreachable or unconfigured during college lab demo | High | Medium | Hybrid persistence defaults to SQLite + `localStorage` fallback; Supabase sync activates cleanly when configured. |
| **R-03** | Browser popup/clipboard blocks on export | Low | Low | Provide graceful toast feedback and fallback Blob `.txt` download alongside copy-to-clipboard. |
| **R-04** | Unauthorized driver access to Admin Gate Terminal | Low | High | Dual-portal login validation + `sessionStorage` isolation + backend `requireRole('ADMIN')` middleware. |
