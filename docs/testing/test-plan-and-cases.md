# Test Plan and Test Cases (Reworked Model)

## 1. Execution Summary
Executed via `npm run test:api` (`server/tests/api.test.ts`) and `npm run build`: **All reworked integration checks and TypeScript/Vite builds passed (exit code 0)**.

---

## 2. Test Case Matrix

| Test ID | Feature | Scenario | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | B. Telemetry | `GET /api/zones/telemetry` | Returns `totalBays = 16`, available/reserved/parked counts, and `sessionRevenue` (₹ INR) | Returned `totalBays = 16` and live INR revenue | **Pass** |
| **TC-02** | A. Auth | Register new driver & login (`user@parkease.com`, `admin@parkease.com`), wrong password | `201`, `200`, and `401` respectively; password hashes omitted | Passed all assertions | **Pass** |
| **TC-03** | C. Vehicles | Create Car & Bike vehicles for driver | `201 Created`, persisted in SQLite | Vehicles created cleanly | **Pass** |
| **TC-04** | C. Booking & INR | Reserve 3h bay on Level B1/B2 | `201 Created`, `totalAmount = hourlyRate * 3`, deterministic 4-digit `entryPin`, QR DataURL | Exact ₹ total & 4-digit PIN issued | **Pass** |
| **TC-05** | C. Conflict Engine | Book second bay with same active vehicle license plate | `409 Conflict` blocking duplicate plate booking | `409 Conflict` returned | **Pass** |
| **TC-06** | C. Bay Rules | Book `MAINTENANCE` bay or mismatch `BIKE` in `CAR` bay | `400 Bad Request` | `400 Bad Request` returned | **Pass** |
| **TC-07** | A. Isolation | Cross-user booking read & non-admin accessing `/api/admin/dashboard` | `403 Forbidden` | `403 Forbidden` returned | **Pass** |
| **TC-08** | E. Gate Terminal | Verify pass by Booking ID (`PK-XXXX`) and by License Plate (`MH-12-TS-9999`) | `200 OK` returning matching pass | Both ID & plate lookups succeeded | **Pass** |
| **TC-09** | D. Driver Pass | Driver simulates arrival Check-In -> `ACTIVE`, double Check-In blocked, Exit & Pay -> `COMPLETED` (`PAID`) | `200`, `400`, `200` responses; bay released | Status & payment updated cleanly | **Pass** |
| **TC-10** | D. Cancellation | Driver cancels upcoming pass before `startTime` | `200 OK`, status `CANCELLED`, bay released | Bay released immediately | **Pass** |
| **TC-11** | C. Auto-Expiry | `CONFIRMED` booking >15m past `startTime` checked by `expireOverdueBookings()` | Transitions to `EXPIRED`; `ACTIVE` sessions untouched | Stale booking expired | **Pass** |
| **TC-12** | E. Maintenance | Admin blocks bay (`MAINTENANCE`) and unblocks (`AVAILABLE`) | `200 OK` + `MAINTENANCE_BLOCKED` / `MAINTENANCE_UNBLOCKED` logged in Live Audit Feed | Both events logged in `recentLogs` | **Pass** |
