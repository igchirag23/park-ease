# ParkEase – Smart Digital Parking Slot Reservation and Management System

ParkEase is a full-stack web application built around a reworked **Agile Model** featuring a **Dual-Portal Sign-In Gate** (Interactive Blueprint Canvas), **16-Bay Multi-Level Underground Map (Level B1 & B2)** with dynamic **₹ INR** pricing, **Smart QR + NFC/FASTag Tickets** (4-digit Gate Entry PIN, Indian HSRP plate badge, laser scan simulation, `.txt` receipt download), an **Admin & Gate Operator Console**, and **Hybrid `localStorage` + Supabase Realtime Cloud Sync**.

---

## Core System Features (A–F)

- **A. Role-Based Authentication & Portal Separation**: Dual-Portal Sign-In Gate (`Driver Portal` & `Admin & Gate Control`) backed by `sessionStorage`, one-click presentation autofill, and an interactive cursor-reactive **Blueprint Login Canvas** with snapped grid cell highlights and subtle foreground parallax.
- **B. Real-Time Telemetry & KPI Dashboard**: Live Occupancy Strip tracking **Total Bays (16)**, **Available Now**, **Reserved / Parked** counts, active pass counts, and **Session Revenue (₹ INR)**.
- **C. Driver Booking & Interactive Facility Map**:
  - **Level B1**: Main Deck (`B1-01`..`B1-04`, ₹40/hr) & North Wing (`B1-05`..`B1-08`, ₹50/hr)
  - **Level B2**: EV Fast-Charging Hub (`B2-01`..`B2-04`, ₹80/hr) & Compact Eco Zone (`B2-05`..`B2-08`, ₹30/hr)
  - Instant category filters (`All Slots`, `Available Only`, `EV Charging`, `Compact`), duplicate license plate prevention, and 1–8 hour dynamic pricing.
- **D. Smart Digital Entry Pass & Receipt Engine**: SVG QR matrix, deterministic 4-digit Gate Entry PIN, Indian HSRP license plate badge, interactive **Simulate Gate Scan** laser sweep animation, one-click clipboard copy, downloadable `.txt` parking receipt (Blob API), and driver Arrival / Exit & Pay / Cancel controls.
- **E. Admin & Gate Operator Console**: Gate Terminal lookup by Booking ID (`PK-8492`) or License Plate with quick-select pass pills, `Check-IN` / `Check-OUT` controls, tabular Bay Inventory with `Block Bay` / `Unblock Bay` maintenance overrides, and chronological Live Audit Feed.
- **F. Free-Tier Cloud Sync & Offline Fallback**: Hybrid persistence saving snapshots in `localStorage` by default and optionally syncing across devices via **Supabase PostgreSQL + Realtime** in the *Free Cloud & Deploy* modal.

---

## Quick Start

```bash
npm run install:all
npm run db:migrate
npm run db:seed
npm run dev
```

- **Frontend UI**: http://localhost:5173
- **Backend API**: http://localhost:5001

### Demo Credentials (One-Click Autofill on Login Gate)
- **Driver Portal**: `user@parkease.com` / `User@123`
- **Admin & Gate Control**: `admin@parkease.com` / `Admin@123`

---

## CCA Documentation
- [Agile Process Model & Project Planning](docs/planning/agile-and-project-plan.md)
- [Problem Statement, Functional Requirements (A–F) & Ethics](docs/requirements/problem-and-requirements.md)
- [DFD, UML, Architecture, ER Diagrams & Data Dictionary](docs/diagrams/system-design-diagrams.md)
- [Test Plan & Test Cases](docs/testing/test-plan-and-cases.md)
