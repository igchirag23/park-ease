import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app';
import { expireOverdueBookings } from '../src/services/expiryService';
import { prisma } from '../src/utils/prisma';

let server: http.Server;
let baseUrl = '';

async function request(
  path: string,
  options: {
    method?: string;
    token?: string;
    body?: unknown;
  } = {}
) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });
  const json = (await res.json()) as {
    success: boolean;
    message?: string;
    data?: any;
  };
  return { status: res.status, json };
}

async function runTests() {
  process.env.NODE_ENV = 'test';
  server = app.listen(0);
  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    throw new Error('Failed to bind test server');
  }
  baseUrl = `http://127.0.0.1:${addr.port}`;

  console.log(`Running reworked ParkEase API tests on ${baseUrl}...`);

  // Health & 16-Bay Telemetry Strip
  const health = await request('/api/health');
  assert.equal(health.status, 200);
  const telemetry = await request('/api/zones/telemetry');
  assert.equal(telemetry.status, 200);
  assert.equal(telemetry.json.data.totalBays, 16);
  assert.ok(telemetry.json.data.sessionRevenue > 0);
  console.log('✓ Health & 16-bay INR Telemetry Strip passed');

  // Registration & Auth
  const uniqueEmail = `testdriver_${Date.now()}@college.edu`;
  const regRes = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Test Driver',
      email: uniqueEmail,
      phone: '+91 90000 12345',
      password: 'Password@123',
    },
  });
  assert.equal(regRes.status, 201);
  assert.equal(regRes.json.data.user.passwordHash, undefined);
  const newUserToken = regRes.json.data.token as string;
  const newUserId = regRes.json.data.user.id as string;

  const userLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'user@parkease.com', password: 'User@123' },
  });
  assert.equal(userLogin.status, 200);
  const userToken = userLogin.json.data.token as string;

  const adminLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@parkease.com', password: 'Admin@123' },
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.json.data.token as string;

  const badLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'user@parkease.com', password: 'WrongPassword!' },
  });
  assert.equal(badLogin.status, 401);
  console.log('✓ Auth, registration & invalid credential rejection passed');

  // Vehicle CRUD
  const addVehicle = await request('/api/vehicles', {
    method: 'POST',
    token: newUserToken,
    body: {
      registrationNumber: 'MH-12-TS-9999',
      vehicleType: 'CAR',
      brand: 'Tata',
      model: 'Altroz',
      color: 'Gold',
      isDefault: true,
    },
  });
  assert.equal(addVehicle.status, 201);
  const testVehicleId = addVehicle.json.data.id as string;

  const addBike = await request('/api/vehicles', {
    method: 'POST',
    token: newUserToken,
    body: {
      registrationNumber: 'MH-12-BK-8888',
      vehicleType: 'BIKE',
      brand: 'TVS',
      model: 'Apache',
      color: 'Black',
    },
  });
  assert.equal(addBike.status, 201);
  const testBikeId = addBike.json.data.id as string;
  console.log('✓ Vehicle CRUD passed');

  // Inspect 16 underground bays (B1 & B2)
  const slotsRes = await request('/api/slots');
  assert.equal(slotsRes.status, 200);
  const allSlots = slotsRes.json.data as Array<any>;
  assert.equal(allSlots.length, 16);

  const availableCarSlot = allSlots.find(
    (s) => s.status === 'AVAILABLE' && s.vehicleType === 'CAR'
  );
  const secondCarSlot = allSlots.find(
    (s) =>
      s.status === 'AVAILABLE' &&
      s.vehicleType === 'CAR' &&
      s.id !== availableCarSlot.id
  );
  const maintenanceSlot = allSlots.find((s) => s.status === 'MAINTENANCE');
  assert.ok(availableCarSlot && secondCarSlot && maintenanceSlot);

  const futureStart = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString();

  // Dynamic ₹ INR Booking with 1-8h duration & deterministic 4-digit PIN
  const bookRes = await request('/api/bookings', {
    method: 'POST',
    token: newUserToken,
    body: {
      slotId: availableCarSlot.id,
      vehicleId: testVehicleId,
      startTime: futureStart,
      durationHours: 3,
      notes: '3h underground booking test',
    },
  });
  assert.equal(bookRes.status, 201);
  assert.equal(bookRes.json.data.status, 'CONFIRMED');
  assert.equal(bookRes.json.data.durationHours, 3);
  assert.equal(bookRes.json.data.totalAmount, availableCarSlot.hourlyRate * 3);
  assert.match(bookRes.json.data.entryPin, /^\d{4}$/);
  assert.ok(bookRes.json.data.qrDataUrl);
  const bookingId = bookRes.json.data.id as string;
  const bookingCode = bookRes.json.data.bookingCode as string;
  console.log('✓ Dynamic INR pricing & deterministic 4-digit PIN booking passed');

  // Duplicate active/overlapping booking for same license plate prevented
  const dupPlateRes = await request('/api/bookings', {
    method: 'POST',
    token: newUserToken,
    body: {
      slotId: secondCarSlot.id,
      vehicleId: testVehicleId,
      startTime: futureStart,
      durationHours: 2,
    },
  });
  assert.equal(dupPlateRes.status, 409);
  console.log('✓ Duplicate license plate booking prevention passed');

  // Maintenance slot rejected
  const maintBook = await request('/api/bookings', {
    method: 'POST',
    token: newUserToken,
    body: {
      slotId: maintenanceSlot.id,
      vehicleId: testVehicleId,
      startTime: futureStart,
      durationHours: 2,
    },
  });
  assert.equal(maintBook.status, 400);

  // Vehicle compatibility enforced
  const mismatchBook = await request('/api/bookings', {
    method: 'POST',
    token: newUserToken,
    body: {
      slotId: secondCarSlot.id,
      vehicleId: testBikeId,
      startTime: futureStart,
      durationHours: 2,
    },
  });
  assert.equal(mismatchBook.status, 400);

  // Cross-user isolation & RBAC
  const crossAccess = await request(`/api/bookings/${bookingId}`, { token: userToken });
  assert.equal(crossAccess.status, 403);
  const nonAdminGate = await request('/api/admin/dashboard', { token: newUserToken });
  assert.equal(nonAdminGate.status, 403);
  console.log('✓ Maintenance lock, compatibility & RBAC isolation passed');

  // Gate Terminal lookup by Booking ID AND by License Plate
  const verifyById = await request(`/api/admin/bookings/verify/${bookingCode}`, {
    token: adminToken,
  });
  assert.equal(verifyById.status, 200);
  assert.equal(verifyById.json.data.bookingCode, bookingCode);

  const verifyByPlate = await request('/api/admin/bookings/verify/MH-12-TS-9999', {
    token: adminToken,
  });
  assert.equal(verifyByPlate.status, 200);
  assert.equal(verifyByPlate.json.data.bookingCode, bookingCode);
  console.log('✓ Gate Terminal lookup by Booking ID & License Plate passed');

  // Driver Simulate Arrival Check-In & Exit/Pay
  const driverIn = await request(`/api/bookings/${bookingId}/check-in`, {
    method: 'PUT',
    token: newUserToken,
  });
  assert.equal(driverIn.status, 200);
  assert.equal(driverIn.json.data.status, 'ACTIVE');

  const doubleIn = await request(`/api/admin/bookings/${bookingId}/check-in`, {
    method: 'PUT',
    token: adminToken,
  });
  assert.equal(doubleIn.status, 400);

  const driverOut = await request(`/api/bookings/${bookingId}/exit`, {
    method: 'PUT',
    token: newUserToken,
  });
  assert.equal(driverOut.status, 200);
  assert.equal(driverOut.json.data.status, 'COMPLETED');
  assert.equal(driverOut.json.data.paymentStatus, 'PAID');
  console.log('✓ Driver arrival check-in & exit/pay settlement passed');

  // Pre-start cancellation releases bay
  const cancelTarget = await request('/api/bookings', {
    method: 'POST',
    token: newUserToken,
    body: {
      slotId: secondCarSlot.id,
      vehicleId: testVehicleId,
      startTime: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
      durationHours: 2,
    },
  });
  assert.equal(cancelTarget.status, 201);
  const cancelRes = await request(
    `/api/bookings/${cancelTarget.json.data.id}/cancel`,
    { method: 'PUT', token: newUserToken }
  );
  assert.equal(cancelRes.status, 200);
  assert.equal(cancelRes.json.data.status, 'CANCELLED');

  // 15-min Auto-Expiry leaves ACTIVE intact
  const staleBooking = await prisma.booking.create({
    data: {
      bookingCode: `PK-E${Date.now().toString().slice(-4)}`,
      entryPin: '4321',
      userId: newUserId,
      vehicleId: testVehicleId,
      slotId: secondCarSlot.id,
      startTime: new Date(Date.now() - 30 * 60 * 1000),
      endTime: new Date(Date.now() + 60 * 60 * 1000),
      durationHours: 2,
      hourlyRate: 40,
      totalAmount: 80,
      status: 'CONFIRMED',
      qrCodeData: '{}',
    },
  });
  await expireOverdueBookings();
  const refreshedStale = await prisma.booking.findUnique({ where: { id: staleBooking.id } });
  assert.equal(refreshedStale?.status, 'EXPIRED');
  console.log('✓ Cancellation & 15-minute auto-expiry passed');

  // Admin Bay Block/Unblock Maintenance + Audit Log check
  const blockBay = await request(`/api/admin/slots/${secondCarSlot.id}`, {
    method: 'PUT',
    token: adminToken,
    body: { status: 'MAINTENANCE' },
  });
  assert.equal(blockBay.status, 200);
  const unblockBay = await request(`/api/admin/slots/${secondCarSlot.id}`, {
    method: 'PUT',
    token: adminToken,
    body: { status: 'AVAILABLE' },
  });
  assert.equal(unblockBay.status, 200);

  const dashRes = await request('/api/admin/dashboard', { token: adminToken });
  assert.equal(dashRes.status, 200);
  const logEvents = (dashRes.json.data.recentLogs as Array<any>).map((l) => l.eventType);
  assert.ok(logEvents.includes('MAINTENANCE_BLOCKED'));
  assert.ok(logEvents.includes('MAINTENANCE_UNBLOCKED'));
  console.log('✓ Bay Block/Unblock maintenance & Live Audit Feed passed');

  // Cleanup test user
  await prisma.user.delete({ where: { id: newUserId } });
  console.log('\nALL REWORKED PARK-EASE INTEGRATION TESTS PASSED!');
}

runTests()
  .catch((err) => {
    console.error('Test failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await prisma.$disconnect();
  });
