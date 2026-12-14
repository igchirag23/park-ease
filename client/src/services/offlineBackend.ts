import { InternalAxiosRequestConfig } from 'axios';
import {
  Booking,
  BookingStatus,
  ParkingLog,
  ParkingSlot,
  ParkingZone,
  SlotStatus,
  User,
  Vehicle,
} from '../types';

interface StoredUser extends User {
  password: string;
}

interface StandaloneDb {
  users: StoredUser[];
  vehicles: Vehicle[];
  zones: ParkingZone[];
  slots: ParkingSlot[];
  bookings: Booking[];
  logs: ParkingLog[];
}

const DB_KEY = 'parkease_standalone_db_v1';

function computePin(code: string): string {
  let hash = 0;
  for (let i = 0; i < code.length; i++) {
    hash = (hash * 31 + code.charCodeAt(i)) % 9000;
  }
  return String(1000 + hash);
}

function hoursFromNow(h: number): string {
  return new Date(Date.now() + h * 3600 * 1000).toISOString();
}

function createInitialDb(): StandaloneDb {
  const nowIso = new Date().toISOString();
  const users: StoredUser[] = [
    {
      id: 'usr-admin',
      name: 'Dr. Vikram Mehta',
      email: 'admin@parkease.com',
      phone: '+91 98200 11001',
      password: 'Admin@123',
      role: 'ADMIN',
      isBlocked: false,
      createdAt: nowIso,
    },
    {
      id: 'usr-driver',
      name: 'Rahul Sharma',
      email: 'user@parkease.com',
      phone: '+91 98765 43210',
      password: 'User@123',
      role: 'USER',
      isBlocked: false,
      createdAt: nowIso,
    },
  ];

  const vehicles: Vehicle[] = [
    {
      id: 'veh-1',
      userId: 'usr-driver',
      registrationNumber: 'MH-12-AB-1042',
      vehicleType: 'CAR',
      brand: 'Hyundai',
      model: 'i20 Sportz',
      color: 'Silver',
      isDefault: true,
      createdAt: nowIso,
    },
    {
      id: 'veh-2',
      userId: 'usr-driver',
      registrationNumber: 'MH-12-EV-8821',
      vehicleType: 'EV',
      brand: 'Tata',
      model: 'Nexon EV',
      color: 'Teal Blue',
      isDefault: false,
      createdAt: nowIso,
    },
    {
      id: 'veh-3',
      userId: 'usr-driver',
      registrationNumber: 'MH-12-BK-3304',
      vehicleType: 'BIKE',
      brand: 'Honda',
      model: 'CB350',
      color: 'Matte Black',
      isDefault: false,
      createdAt: nowIso,
    },
  ];

  const zones: ParkingZone[] = [
    {
      id: 'zone-b1',
      code: 'B1',
      name: 'Level B1 – Standard Main Deck & North Wing',
      description: 'Underground Deck 1 featuring Standard Main Deck (₹40/hr) and North Wing (₹50/hr) bays.',
      location: 'Underground Level B1 • Gate Entry Ramp 1',
      zoneType: 'MAIN',
      createdAt: nowIso,
    },
    {
      id: 'zone-b2',
      code: 'B2',
      name: 'Level B2 – EV Fast-Charging Hub & Compact Eco Zone',
      description: 'Underground Deck 2 with EV Fast-Charging Hub (₹80/hr) and Compact Eco Zone (₹30/hr).',
      location: 'Underground Level B2 • Lower Ramp',
      zoneType: 'EV',
      createdAt: nowIso,
    },
  ];

  const slots: ParkingSlot[] = [
    { id: 's-b1-01', slotNumber: 'B1-01', zoneId: 'zone-b1', wing: 'Main Deck', hourlyRate: 40, vehicleType: 'CAR', slotCategory: 'REGULAR', status: 'AVAILABLE', distanceFromEntrance: 12 },
    { id: 's-b1-02', slotNumber: 'B1-02', zoneId: 'zone-b1', wing: 'Main Deck', hourlyRate: 40, vehicleType: 'CAR', slotCategory: 'REGULAR', status: 'OCCUPIED', distanceFromEntrance: 16 },
    { id: 's-b1-03', slotNumber: 'B1-03', zoneId: 'zone-b1', wing: 'Main Deck', hourlyRate: 40, vehicleType: 'CAR', slotCategory: 'REGULAR', status: 'RESERVED', distanceFromEntrance: 20 },
    { id: 's-b1-04', slotNumber: 'B1-04', zoneId: 'zone-b1', wing: 'Main Deck', hourlyRate: 40, vehicleType: 'CAR', slotCategory: 'REGULAR', status: 'AVAILABLE', distanceFromEntrance: 24 },
    { id: 's-b1-05', slotNumber: 'B1-05', zoneId: 'zone-b1', wing: 'North Wing', hourlyRate: 50, vehicleType: 'CAR', slotCategory: 'ACCESSIBLE', status: 'AVAILABLE', distanceFromEntrance: 10 },
    { id: 's-b1-06', slotNumber: 'B1-06', zoneId: 'zone-b1', wing: 'North Wing', hourlyRate: 50, vehicleType: 'CAR', slotCategory: 'STAFF', status: 'OCCUPIED', distanceFromEntrance: 14 },
    { id: 's-b1-07', slotNumber: 'B1-07', zoneId: 'zone-b1', wing: 'North Wing', hourlyRate: 50, vehicleType: 'CAR', slotCategory: 'REGULAR', status: 'AVAILABLE', distanceFromEntrance: 18 },
    { id: 's-b1-08', slotNumber: 'B1-08', zoneId: 'zone-b1', wing: 'North Wing', hourlyRate: 50, vehicleType: 'CAR', slotCategory: 'REGULAR', status: 'MAINTENANCE', distanceFromEntrance: 22 },

    { id: 's-b2-01', slotNumber: 'B2-01', zoneId: 'zone-b2', wing: 'EV Fast-Charging Hub', hourlyRate: 80, vehicleType: 'EV', slotCategory: 'EV_CHARGING', status: 'OCCUPIED', distanceFromEntrance: 15 },
    { id: 's-b2-02', slotNumber: 'B2-02', zoneId: 'zone-b2', wing: 'EV Fast-Charging Hub', hourlyRate: 80, vehicleType: 'EV', slotCategory: 'EV_CHARGING', status: 'RESERVED', distanceFromEntrance: 19 },
    { id: 's-b2-03', slotNumber: 'B2-03', zoneId: 'zone-b2', wing: 'EV Fast-Charging Hub', hourlyRate: 80, vehicleType: 'EV', slotCategory: 'EV_CHARGING', status: 'AVAILABLE', distanceFromEntrance: 23 },
    { id: 's-b2-04', slotNumber: 'B2-04', zoneId: 'zone-b2', wing: 'EV Fast-Charging Hub', hourlyRate: 80, vehicleType: 'EV', slotCategory: 'EV_CHARGING', status: 'AVAILABLE', distanceFromEntrance: 27 },
    { id: 's-b2-05', slotNumber: 'B2-05', zoneId: 'zone-b2', wing: 'Compact Eco Zone', hourlyRate: 30, vehicleType: 'CAR', slotCategory: 'COMPACT', status: 'AVAILABLE', distanceFromEntrance: 30 },
    { id: 's-b2-06', slotNumber: 'B2-06', zoneId: 'zone-b2', wing: 'Compact Eco Zone', hourlyRate: 30, vehicleType: 'CAR', slotCategory: 'COMPACT', status: 'AVAILABLE', distanceFromEntrance: 34 },
    { id: 's-b2-07', slotNumber: 'B2-07', zoneId: 'zone-b2', wing: 'Compact Eco Zone', hourlyRate: 30, vehicleType: 'BIKE', slotCategory: 'COMPACT', status: 'OCCUPIED', distanceFromEntrance: 38 },
    { id: 's-b2-08', slotNumber: 'B2-08', zoneId: 'zone-b2', wing: 'Compact Eco Zone', hourlyRate: 30, vehicleType: 'BIKE', slotCategory: 'COMPACT', status: 'AVAILABLE', distanceFromEntrance: 42 },
  ];

  const bookings: Booking[] = [
    {
      id: 'bkg-8492',
      bookingCode: 'PK-8492',
      entryPin: computePin('PK-8492'),
      userId: 'usr-driver',
      vehicleId: 'veh-1',
      slotId: 's-b1-02',
      startTime: hoursFromNow(-1),
      endTime: hoursFromNow(3),
      durationHours: 4,
      hourlyRate: 40,
      totalAmount: 160,
      paymentStatus: 'PAID',
      status: 'ACTIVE',
      qrCodeData: JSON.stringify({ bookingCode: 'PK-8492', entryPin: computePin('PK-8492'), slotNumber: 'B1-02', system: 'PARKEASE' }),
      createdAt: hoursFromNow(-1),
      checkInTime: hoursFromNow(-0.9),
    },
    {
      id: 'bkg-8495',
      bookingCode: 'PK-8495',
      entryPin: computePin('PK-8495'),
      userId: 'usr-driver',
      vehicleId: 'veh-2',
      slotId: 's-b2-02',
      startTime: hoursFromNow(2),
      endTime: hoursFromNow(5),
      durationHours: 3,
      hourlyRate: 80,
      totalAmount: 240,
      paymentStatus: 'PENDING',
      status: 'CONFIRMED',
      qrCodeData: JSON.stringify({ bookingCode: 'PK-8495', entryPin: computePin('PK-8495'), slotNumber: 'B2-02', system: 'PARKEASE' }),
      createdAt: nowIso,
    },
    {
      id: 'bkg-8410',
      bookingCode: 'PK-8410',
      entryPin: computePin('PK-8410'),
      userId: 'usr-driver',
      vehicleId: 'veh-1',
      slotId: 's-b1-01',
      startTime: hoursFromNow(-24),
      endTime: hoursFromNow(-21),
      durationHours: 3,
      hourlyRate: 40,
      totalAmount: 120,
      paymentStatus: 'PAID',
      status: 'COMPLETED',
      qrCodeData: JSON.stringify({ bookingCode: 'PK-8410', entryPin: computePin('PK-8410'), slotNumber: 'B1-01', system: 'PARKEASE' }),
      createdAt: hoursFromNow(-24),
      checkInTime: hoursFromNow(-23.9),
      checkOutTime: hoursFromNow(-21),
    },
  ];

  const logs: ParkingLog[] = [
    {
      id: 'log-1',
      bookingId: 'bkg-8492',
      slotId: 's-b1-02',
      eventType: 'CHECKED_IN',
      eventTime: hoursFromNow(-0.9),
      notes: 'Gate barrier opened for PK-8492 at B1-02',
    },
    {
      id: 'log-2',
      bookingId: 'bkg-8495',
      slotId: 's-b2-02',
      eventType: 'CREATED',
      eventTime: nowIso,
      notes: `Pass PK-8495 (PIN ${computePin('PK-8495')}) reserved for B2-02 • ₹240`,
    },
    {
      id: 'log-3',
      slotId: 's-b1-08',
      eventType: 'MAINTENANCE_BLOCKED',
      eventTime: hoursFromNow(-3),
      notes: 'Bay B1-08 locked for sensor & epoxy line repainting',
    },
  ];

  return { users, vehicles, zones, slots, bookings, logs };
}

function loadDb(): StandaloneDb {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw) as StandaloneDb;
  } catch {
    // ignore
  }
  const initial = createInitialDb();
  localStorage.setItem(DB_KEY, JSON.stringify(initial));
  return initial;
}

function saveDb(db: StandaloneDb) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function sanitizeUser(u: StoredUser): User {
  const { password: _p, ...rest } = u;
  return rest;
}

function enrichSlot(db: StandaloneDb, slot: ParkingSlot): ParkingSlot {
  const zone = db.zones.find((z) => z.id === slot.zoneId);
  return {
    ...slot,
    zone: zone
      ? {
          id: zone.id,
          code: zone.code,
          name: zone.name,
          zoneType: zone.zoneType,
          location: zone.location,
        }
      : undefined,
    bookings: db.bookings
      .filter(
        (b) =>
          b.slotId === slot.id &&
          (b.status === 'CONFIRMED' || b.status === 'PENDING' || b.status === 'ACTIVE') &&
          new Date(b.endTime).getTime() > Date.now()
      )
      .map((b) => ({
        id: b.id,
        startTime: b.startTime,
        endTime: b.endTime,
        status: b.status,
      })),
  };
}

function enrichBooking(db: StandaloneDb, b: Booking): Booking {
  const u = db.users.find((x) => x.id === b.userId);
  const v = db.vehicles.find((x) => x.id === b.vehicleId);
  const s = db.slots.find((x) => x.id === b.slotId);
  return {
    ...b,
    user: u ? { id: u.id, name: u.name, email: u.email, phone: u.phone } : undefined,
    vehicle: v,
    slot: s ? enrichSlot(db, s) : undefined,
    logs: db.logs.filter((l) => l.bookingId === b.id),
  };
}

function syncSlot(db: StandaloneDb, slotId: string) {
  const slot = db.slots.find((s) => s.id === slotId);
  if (!slot || slot.status === 'MAINTENANCE') return;
  const now = Date.now();
  const hasActive = db.bookings.some(
    (b) => b.slotId === slotId && b.status === 'ACTIVE'
  );
  if (hasActive) {
    slot.status = 'OCCUPIED';
    return;
  }
  const hasUpcoming = db.bookings.some(
    (b) =>
      b.slotId === slotId &&
      (b.status === 'CONFIRMED' || b.status === 'PENDING') &&
      new Date(b.endTime).getTime() > now &&
      new Date(b.startTime).getTime() <= now + 6 * 3600 * 1000
  );
  slot.status = hasUpcoming ? 'RESERVED' : 'AVAILABLE';
}

function fail(status: number, message: string): never {
  const err = new Error(message) as Error & {
    isAxiosError?: boolean;
    response?: { status: number; data: { success: false; message: string } };
  };
  err.isAxiosError = true;
  err.response = { status, data: { success: false, message } };
  throw err;
}

function parseBody(raw: unknown): Record<string, any> {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as Record<string, any>;
    } catch {
      return {};
    }
  }
  return raw as Record<string, any>;
}

function getAuthUser(db: StandaloneDb, config: InternalAxiosRequestConfig): StoredUser {
  const auth = (config.headers?.Authorization as string) || '';
  const token = auth.replace(/^Bearer\s+/i, '').trim();
  if (!token.startsWith('offline-token:')) {
    fail(401, 'Authentication required. Please log in.');
  }
  const userId = token.slice('offline-token:'.length);
  const user = db.users.find((u) => u.id === userId);
  if (!user) fail(401, 'Session expired. Please log in again.');
  if (user.isBlocked) fail(403, 'Your account has been blocked by an administrator.');
  return user;
}

export async function handleOfflineApiRequest(
  config: InternalAxiosRequestConfig
): Promise<{ status: number; data: { success: true; data: any; message?: string } }> {
  const db = loadDb();
  const method = (config.method || 'GET').toUpperCase();
  const rawUrl = (config.url || '').split('?')[0];
  const path = rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`;
  const body = parseBody(config.data);
  const params = (config.params || {}) as Record<string, string>;

  const ok = (data: any, message?: string, status = 200) => ({
    status,
    data: { success: true as const, ...(message ? { message } : {}), data },
  });

  // AUTH
  if (method === 'POST' && path === '/auth/register') {
    const email = String(body.email || '').trim().toLowerCase();
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const password = String(body.password || '');
    if (!email || !name || !phone || password.length < 6) {
      fail(400, 'Please provide valid name, email, phone, and password (6+ chars).');
    }
    if (db.users.some((u) => u.email === email)) {
      fail(409, 'An account with this email already exists.');
    }
    const newUser: StoredUser = {
      id: `usr-${Date.now()}`,
      name,
      email,
      phone,
      password,
      role: 'USER',
      isBlocked: false,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    saveDb(db);
    return ok({ token: `offline-token:${newUser.id}`, user: sanitizeUser(newUser) }, 'Registration successful!', 201);
  }

  if (method === 'POST' && path === '/auth/login') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const user = db.users.find((u) => u.email === email && u.password === password);
    if (!user) fail(401, 'Invalid email or password.');
    if (user.isBlocked) fail(403, 'Your account has been blocked by an administrator.');
    return ok({ token: `offline-token:${user.id}`, user: sanitizeUser(user) }, 'Logged in.');
  }

  if (method === 'GET' && path === '/auth/me') {
    const user = getAuthUser(db, config);
    return ok({ user: sanitizeUser(user) });
  }

  // PROFILE
  if (method === 'GET' && path === '/users/profile') {
    const user = getAuthUser(db, config);
    return ok({
      ...sanitizeUser(user),
      _count: {
        vehicles: db.vehicles.filter((v) => v.userId === user.id).length,
        bookings: db.bookings.filter((b) => b.userId === user.id).length,
      },
    });
  }

  if (method === 'PUT' && path === '/users/profile') {
    const user = getAuthUser(db, config);
    user.name = String(body.name || user.name).trim();
    user.phone = String(body.phone || user.phone).trim();
    saveDb(db);
    return ok(sanitizeUser(user), 'Profile updated.');
  }

  if (method === 'PUT' && path === '/users/change-password') {
    const user = getAuthUser(db, config);
    if (user.password !== body.currentPassword) fail(400, 'Current password is incorrect.');
    user.password = String(body.newPassword);
    saveDb(db);
    return ok(null, 'Password updated.');
  }

  // VEHICLES
  if (method === 'GET' && path === '/vehicles') {
    const user = getAuthUser(db, config);
    return ok(db.vehicles.filter((v) => v.userId === user.id));
  }

  if (method === 'POST' && path === '/vehicles') {
    const user = getAuthUser(db, config);
    const reg = String(body.registrationNumber || '').trim().toUpperCase();
    const mine = db.vehicles.filter((v) => v.userId === user.id);
    if (mine.some((v) => v.registrationNumber === reg)) {
      fail(409, 'This vehicle registration number is already saved.');
    }
    const isDefault = Boolean(body.isDefault) || mine.length === 0;
    if (isDefault) mine.forEach((v) => (v.isDefault = false));
    const veh: Vehicle = {
      id: `veh-${Date.now()}`,
      userId: user.id,
      registrationNumber: reg,
      vehicleType: body.vehicleType || 'CAR',
      brand: String(body.brand || ''),
      model: String(body.model || ''),
      color: String(body.color || ''),
      isDefault,
      createdAt: new Date().toISOString(),
    };
    db.vehicles.push(veh);
    saveDb(db);
    return ok(veh, 'Vehicle added.', 201);
  }

  if (method === 'PUT' && path.startsWith('/vehicles/')) {
    const user = getAuthUser(db, config);
    const id = path.split('/')[2];
    const veh = db.vehicles.find((v) => v.id === id && v.userId === user.id);
    if (!veh) fail(404, 'Vehicle not found.');
    if (body.isDefault) {
      db.vehicles.filter((v) => v.userId === user.id).forEach((v) => (v.isDefault = false));
    }
    Object.assign(veh, {
      ...(body.registrationNumber ? { registrationNumber: String(body.registrationNumber).toUpperCase() } : {}),
      ...(body.vehicleType ? { vehicleType: body.vehicleType } : {}),
      ...(body.brand ? { brand: body.brand } : {}),
      ...(body.model ? { model: body.model } : {}),
      ...(body.color ? { color: body.color } : {}),
      ...(body.isDefault !== undefined ? { isDefault: Boolean(body.isDefault) } : {}),
    });
    saveDb(db);
    return ok(veh, 'Vehicle updated.');
  }

  if (method === 'DELETE' && path.startsWith('/vehicles/')) {
    const user = getAuthUser(db, config);
    const id = path.split('/')[2];
    const idx = db.vehicles.findIndex((v) => v.id === id && v.userId === user.id);
    if (idx === -1) fail(404, 'Vehicle not found.');
    const hasActive = db.bookings.some(
      (b) => b.vehicleId === id && (b.status === 'CONFIRMED' || b.status === 'ACTIVE' || b.status === 'PENDING')
    );
    if (hasActive) fail(400, 'Cannot delete a vehicle with active or upcoming reservations.');
    db.vehicles.splice(idx, 1);
    saveDb(db);
    return ok(null, 'Vehicle removed.');
  }

  // ZONES & TELEMETRY
  if (method === 'GET' && path === '/zones/telemetry') {
    const activePassCount = db.bookings.filter(
      (b) => b.status === 'ACTIVE' || b.status === 'CONFIRMED'
    ).length;
    const sessionRevenue = db.bookings
      .filter((b) => b.status === 'ACTIVE' || b.status === 'CONFIRMED' || b.status === 'COMPLETED')
      .reduce((s, b) => s + b.totalAmount, 0);
    return ok({
      totalBays: db.slots.length,
      availableNow: db.slots.filter((s) => s.status === 'AVAILABLE').length,
      reservedCount: db.slots.filter((s) => s.status === 'RESERVED').length,
      parkedCount: db.slots.filter((s) => s.status === 'OCCUPIED').length,
      maintenanceCount: db.slots.filter((s) => s.status === 'MAINTENANCE').length,
      activePassCount,
      sessionRevenue,
    });
  }

  if (method === 'GET' && path === '/zones') {
    return ok(
      db.zones.map((z) => {
        const zs = db.slots.filter((s) => s.zoneId === z.id);
        return {
          ...z,
          stats: {
            total: zs.length,
            available: zs.filter((s) => s.status === 'AVAILABLE').length,
            reserved: zs.filter((s) => s.status === 'RESERVED').length,
            occupied: zs.filter((s) => s.status === 'OCCUPIED').length,
            maintenance: zs.filter((s) => s.status === 'MAINTENANCE').length,
          },
        };
      })
    );
  }

  // SLOTS
  if (method === 'GET' && path === '/slots') {
    return ok(db.slots.map((s) => enrichSlot(db, s)));
  }

  if (method === 'GET' && path === '/slots/available') {
    const startMs = params.startTime ? new Date(params.startTime).getTime() : 0;
    const endMs = params.endTime ? new Date(params.endTime).getTime() : 0;
    const list = db.slots.filter((s) => {
      if (s.status === 'MAINTENANCE') return false;
      if (params.zoneId && s.zoneId !== params.zoneId) return false;
      if (params.vehicleType && s.vehicleType !== params.vehicleType) return false;
      if (startMs && endMs) {
        const conflict = db.bookings.some(
          (b) =>
            b.slotId === s.id &&
            (b.status === 'CONFIRMED' || b.status === 'PENDING' || b.status === 'ACTIVE') &&
            new Date(b.startTime).getTime() < endMs &&
            new Date(b.endTime).getTime() > startMs
        );
        return !conflict;
      }
      return s.status === 'AVAILABLE';
    });
    return ok(list.map((s) => enrichSlot(db, s)));
  }

  if (method === 'GET' && path.startsWith('/slots/')) {
    const id = path.split('/')[2];
    const s = db.slots.find((x) => x.id === id);
    if (!s) fail(404, 'Parking bay not found.');
    return ok(enrichSlot(db, s));
  }

  // BOOKINGS
  if (method === 'POST' && path === '/bookings') {
    const user = getAuthUser(db, config);
    const vehicle = db.vehicles.find((v) => v.id === body.vehicleId && v.userId === user.id);
    if (!vehicle) fail(404, 'Selected vehicle not found.');
    const slot = db.slots.find((s) => s.id === body.slotId);
    if (!slot) fail(404, 'Selected bay not found.');
    if (slot.status === 'MAINTENANCE') fail(400, `Bay ${slot.slotNumber} is under maintenance.`);
    if (slot.vehicleType !== vehicle.vehicleType) {
      fail(400, `Vehicle type mismatch: ${vehicle.vehicleType} cannot park in ${slot.vehicleType} bay ${slot.slotNumber}.`);
    }
    const startMs = new Date(body.startTime).getTime();
    const durationHours = Number(body.durationHours || 2);
    const endMs = body.endTime
      ? new Date(body.endTime).getTime()
      : startMs + durationHours * 3600 * 1000;
    if (startMs >= endMs) fail(400, 'Start time must be before end time.');

    const slotConflict = db.bookings.some(
      (b) =>
        b.slotId === slot.id &&
        (b.status === 'CONFIRMED' || b.status === 'ACTIVE' || b.status === 'PENDING') &&
        new Date(b.startTime).getTime() < endMs &&
        new Date(b.endTime).getTime() > startMs
    );
    if (slotConflict) fail(409, `Bay ${slot.slotNumber} is already booked in this window.`);

    const plateConflict = db.bookings.some((b) => {
      const bv = db.vehicles.find((v) => v.id === b.vehicleId);
      return (
        bv?.registrationNumber === vehicle.registrationNumber &&
        (b.status === 'CONFIRMED' || b.status === 'ACTIVE' || b.status === 'PENDING') &&
        new Date(b.startTime).getTime() < endMs &&
        new Date(b.endTime).getTime() > startMs
      );
    });
    if (plateConflict) {
      fail(409, `Vehicle ${vehicle.registrationNumber} already has an active or overlapping pass.`);
    }

    const bookingCode = `PK-${Math.floor(1000 + Math.random() * 9000)}`;
    const entryPin = computePin(bookingCode);
    const totalAmount = slot.hourlyRate * durationHours;
    const newBooking: Booking = {
      id: `bkg-${Date.now()}`,
      bookingCode,
      entryPin,
      userId: user.id,
      vehicleId: vehicle.id,
      slotId: slot.id,
      startTime: new Date(startMs).toISOString(),
      endTime: new Date(endMs).toISOString(),
      durationHours,
      hourlyRate: slot.hourlyRate,
      totalAmount,
      paymentStatus: 'PENDING',
      status: 'CONFIRMED',
      qrCodeData: JSON.stringify({
        bookingCode,
        entryPin,
        slotNumber: slot.slotNumber,
        wing: slot.wing,
        vehicle: vehicle.registrationNumber,
        totalAmount,
        currency: 'INR',
        system: 'PARKEASE',
      }),
      notes: body.notes,
      createdAt: new Date().toISOString(),
    };
    db.bookings.unshift(newBooking);
    db.logs.unshift({
      id: `log-${Date.now()}`,
      bookingId: newBooking.id,
      slotId: slot.id,
      eventType: 'CREATED',
      eventTime: new Date().toISOString(),
      notes: `Pass ${bookingCode} (PIN ${entryPin}) reserved for ${slot.slotNumber} • ₹${totalAmount}`,
    });
    syncSlot(db, slot.id);
    saveDb(db);
    return ok(enrichBooking(db, newBooking), 'Parking bay reserved.', 201);
  }

  if (method === 'GET' && path === '/bookings/my') {
    const user = getAuthUser(db, config);
    const list = db.bookings
      .filter((b) => b.userId === user.id)
      .map((b) => enrichBooking(db, b));
    return ok(list);
  }

  if (method === 'GET' && path.startsWith('/bookings/')) {
    const user = getAuthUser(db, config);
    const id = path.split('/')[2];
    const b = db.bookings.find((x) => x.id === id);
    if (!b) fail(404, 'Booking not found.');
    if (user.role !== 'ADMIN' && b.userId !== user.id) fail(403, 'Access denied.');
    return ok(enrichBooking(db, b));
  }

  if (method === 'PUT' && /^\/bookings\/[^/]+\/(cancel|check-in|exit)$/.test(path)) {
    const user = getAuthUser(db, config);
    const [, , id, action] = path.split('/');
    const b = db.bookings.find((x) => x.id === id);
    if (!b) fail(404, 'Booking not found.');
    if (user.role !== 'ADMIN' && b.userId !== user.id) fail(403, 'Access denied.');
    const slot = db.slots.find((s) => s.id === b.slotId);

    if (action === 'cancel') {
      if (b.status !== 'CONFIRMED' && b.status !== 'PENDING') fail(400, 'Cannot cancel this pass.');
      b.status = 'CANCELLED';
      db.logs.unshift({
        id: `log-${Date.now()}`,
        bookingId: b.id,
        slotId: b.slotId,
        eventType: 'CANCELLED',
        eventTime: new Date().toISOString(),
        notes: `Pass ${b.bookingCode} cancelled • ${slot?.slotNumber} released`,
      });
    } else if (action === 'check-in') {
      if (b.status !== 'CONFIRMED' && b.status !== 'PENDING') fail(400, 'Cannot check in.');
      b.status = 'ACTIVE';
      b.checkInTime = new Date().toISOString();
      if (slot) slot.status = 'OCCUPIED';
      db.logs.unshift({
        id: `log-${Date.now()}`,
        bookingId: b.id,
        slotId: b.slotId,
        eventType: 'CHECKED_IN',
        eventTime: new Date().toISOString(),
        notes: `Arrival check-in confirmed for ${b.bookingCode} at ${slot?.slotNumber}`,
      });
    } else if (action === 'exit') {
      if (b.status !== 'ACTIVE') fail(400, 'Pass is not active.');
      b.status = 'COMPLETED';
      b.paymentStatus = 'PAID';
      b.checkOutTime = new Date().toISOString();
      db.logs.unshift({
        id: `log-${Date.now()}`,
        bookingId: b.id,
        slotId: b.slotId,
        eventType: 'CHECKED_OUT',
        eventTime: new Date().toISOString(),
        notes: `Session completed for ${b.bookingCode} • ₹${b.totalAmount} settled`,
      });
    }
    syncSlot(db, b.slotId);
    saveDb(db);
    return ok(enrichBooking(db, b));
  }

  // ADMIN ROUTES
  if (path.startsWith('/admin')) {
    const admin = getAuthUser(db, config);
    if (admin.role !== 'ADMIN') fail(403, 'Access denied. Admin role required.');

    if (method === 'GET' && path === '/admin/dashboard') {
      const totalSlots = db.slots.length;
      const availableSlots = db.slots.filter((s) => s.status === 'AVAILABLE').length;
      const reservedSlots = db.slots.filter((s) => s.status === 'RESERVED').length;
      const occupiedSlots = db.slots.filter((s) => s.status === 'OCCUPIED').length;
      const maintenanceSlots = db.slots.filter((s) => s.status === 'MAINTENANCE').length;
      const operational = totalSlots - maintenanceSlots;
      const occupancyPercentage =
        operational > 0 ? Math.round(((occupiedSlots + reservedSlots) / operational) * 100) : 0;
      const activeSessions = db.bookings.filter((b) => b.status === 'ACTIVE').length;
      const activePassCount = db.bookings.filter(
        (b) => b.status === 'ACTIVE' || b.status === 'CONFIRMED'
      ).length;
      const sessionRevenue = db.bookings
        .filter((b) => b.status === 'ACTIVE' || b.status === 'CONFIRMED' || b.status === 'COMPLETED')
        .reduce((s, b) => s + b.totalAmount, 0);

      return ok({
        stats: {
          totalSlots,
          availableSlots,
          reservedSlots,
          occupiedSlots,
          maintenanceSlots,
          totalBookingsToday: db.bookings.length,
          activeSessions,
          activePassCount,
          occupancyPercentage,
          sessionRevenue,
          collectedRevenue: sessionRevenue,
        },
        charts: {
          weeklyTrends: [
            { day: 'Mon', date: '2026-12-08', bookings: 4, completed: 4 },
            { day: 'Tue', date: '2026-12-09', bookings: 6, completed: 5 },
            { day: 'Wed', date: '2026-12-10', bookings: 5, completed: 5 },
            { day: 'Thu', date: '2026-12-11', bookings: 7, completed: 6 },
            { day: 'Fri', date: '2026-12-12', bookings: 8, completed: 7 },
            { day: 'Sat', date: '2026-12-13', bookings: 5, completed: 4 },
            { day: 'Sun', date: '2026-12-14', bookings: db.bookings.length, completed: db.bookings.filter((b) => b.status === 'COMPLETED').length },
          ],
          peakHours: [
            { hour: '08:00', bookings: 2 },
            { hour: '10:00', bookings: 5 },
            { hour: '12:00', bookings: 4 },
            { hour: '14:00', bookings: 6 },
            { hour: '16:00', bookings: 3 },
            { hour: '18:00', bookings: 2 },
          ],
          vehicleDistribution: [
            { name: 'CAR', value: db.bookings.filter((b) => db.vehicles.find((v) => v.id === b.vehicleId)?.vehicleType === 'CAR').length || 1 },
            { name: 'BIKE', value: db.bookings.filter((b) => db.vehicles.find((v) => v.id === b.vehicleId)?.vehicleType === 'BIKE').length || 1 },
            { name: 'EV', value: db.bookings.filter((b) => db.vehicles.find((v) => v.id === b.vehicleId)?.vehicleType === 'EV').length || 1 },
          ],
          zoneUtilization: db.zones.map((z) => {
            const zs = db.slots.filter((s) => s.zoneId === z.id);
            const used = zs.filter((s) => s.status === 'OCCUPIED' || s.status === 'RESERVED').length;
            return {
              id: z.id,
              code: z.code,
              name: z.name,
              total: zs.length,
              used,
              available: zs.filter((s) => s.status === 'AVAILABLE').length,
              maintenance: zs.filter((s) => s.status === 'MAINTENANCE').length,
              utilization: zs.length > 0 ? Math.round((used / zs.length) * 100) : 0,
            };
          }),
        },
        recentLogs: db.logs.slice(0, 25),
      });
    }

    if (method === 'GET' && path === '/admin/bookings') {
      const q = (params.search || '').toLowerCase();
      const list = db.bookings
        .map((b) => enrichBooking(db, b))
        .filter((b) => {
          if (params.status && params.status !== 'ALL' && b.status !== params.status) return false;
          if (q) {
            const hay = `${b.bookingCode} ${b.user?.name} ${b.vehicle?.registrationNumber} ${b.slot?.slotNumber}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
      return ok(list);
    }

    if (method === 'GET' && path.startsWith('/admin/bookings/verify/')) {
      const raw = decodeURIComponent(path.replace('/admin/bookings/verify/', '')).trim().toUpperCase();
      let code = raw;
      if (raw.startsWith('{')) {
        try {
          code = (JSON.parse(raw).bookingCode || raw).toUpperCase();
        } catch {
          // ignore
        }
      }
      const match =
        db.bookings.find((b) => b.bookingCode.toUpperCase() === code) ||
        db.bookings.find((b) => {
          const v = db.vehicles.find((veh) => veh.id === b.vehicleId);
          return v?.registrationNumber.toUpperCase().includes(code);
        });
      if (!match) fail(404, `No pass found matching "${code}".`);
      return ok(enrichBooking(db, match));
    }

    if (method === 'PUT' && /^\/admin\/bookings\/[^/]+\/(check-in|check-out|cancel|approve)$/.test(path)) {
      const [, , , id, action] = path.split('/');
      const b = db.bookings.find((x) => x.id === id);
      if (!b) fail(404, 'Booking not found.');
      const slot = db.slots.find((s) => s.id === b.slotId);
      if (action === 'check-in') {
        if (b.status === 'ACTIVE') fail(400, 'Already checked in.');
        b.status = 'ACTIVE';
        b.checkInTime = new Date().toISOString();
        if (slot) slot.status = 'OCCUPIED';
        db.logs.unshift({
          id: `log-${Date.now()}`,
          bookingId: b.id,
          slotId: b.slotId,
          eventType: 'CHECKED_IN',
          eventTime: new Date().toISOString(),
          notes: `Gate barrier opened for ${b.bookingCode} at ${slot?.slotNumber}`,
        });
      } else if (action === 'check-out') {
        if (b.status !== 'ACTIVE') fail(400, 'Booking must be active to check out.');
        b.status = 'COMPLETED';
        b.paymentStatus = 'PAID';
        b.checkOutTime = new Date().toISOString();
        db.logs.unshift({
          id: `log-${Date.now()}`,
          bookingId: b.id,
          slotId: b.slotId,
          eventType: 'CHECKED_OUT',
          eventTime: new Date().toISOString(),
          notes: `Session completed for ${b.bookingCode} • ₹${b.totalAmount} settled`,
        });
      } else if (action === 'cancel') {
        b.status = 'CANCELLED';
        db.logs.unshift({
          id: `log-${Date.now()}`,
          bookingId: b.id,
          slotId: b.slotId,
          eventType: 'CANCELLED',
          eventTime: new Date().toISOString(),
          notes: `Pass ${b.bookingCode} cancelled by admin`,
        });
      } else if (action === 'approve') {
        b.status = 'CONFIRMED';
      }
      syncSlot(db, b.slotId);
      saveDb(db);
      return ok(enrichBooking(db, b));
    }

    if (method === 'POST' && path === '/admin/slots') {
      const slot: ParkingSlot = {
        id: `s-${Date.now()}`,
        slotNumber: String(body.slotNumber).toUpperCase(),
        zoneId: body.zoneId,
        wing: body.wing || 'Main Deck',
        hourlyRate: Number(body.hourlyRate || 40),
        vehicleType: body.vehicleType || 'CAR',
        slotCategory: body.slotCategory || 'REGULAR',
        status: (body.status || 'AVAILABLE') as SlotStatus,
        distanceFromEntrance: Number(body.distanceFromEntrance || 25),
      };
      db.slots.push(slot);
      saveDb(db);
      return ok(enrichSlot(db, slot), 'Bay created.', 201);
    }

    if (method === 'PUT' && path.startsWith('/admin/slots/')) {
      const id = path.split('/')[3];
      const slot = db.slots.find((s) => s.id === id);
      if (!slot) fail(404, 'Bay not found.');
      const prevStatus = slot.status;
      Object.assign(slot, body);
      if (body.status && body.status !== prevStatus) {
        if (body.status === 'MAINTENANCE') {
          db.logs.unshift({
            id: `log-${Date.now()}`,
            slotId: slot.id,
            eventType: 'MAINTENANCE_BLOCKED',
            eventTime: new Date().toISOString(),
            notes: `Bay ${slot.slotNumber} locked for maintenance by admin`,
          });
        } else if (prevStatus === 'MAINTENANCE') {
          db.logs.unshift({
            id: `log-${Date.now()}`,
            slotId: slot.id,
            eventType: 'MAINTENANCE_UNBLOCKED',
            eventTime: new Date().toISOString(),
            notes: `Bay ${slot.slotNumber} unblocked and set to ${body.status}`,
          });
        }
      }
      saveDb(db);
      return ok(enrichSlot(db, slot), 'Bay updated.');
    }

    if (method === 'DELETE' && path.startsWith('/admin/slots/')) {
      const id = path.split('/')[3];
      const idx = db.slots.findIndex((s) => s.id === id);
      if (idx === -1) fail(404, 'Bay not found.');
      db.slots.splice(idx, 1);
      saveDb(db);
      return ok(null, 'Bay deleted.');
    }

    if (method === 'GET' && path === '/admin/users') {
      return ok(
        db.users.map((u) => ({
          ...sanitizeUser(u),
          _count: {
            vehicles: db.vehicles.filter((v) => v.userId === u.id).length,
            bookings: db.bookings.filter((b) => b.userId === u.id).length,
          },
          bookings: db.bookings
            .filter((b) => b.userId === u.id)
            .slice(0, 5)
            .map((b) => ({
              id: b.id,
              bookingCode: b.bookingCode,
              status: b.status,
              startTime: b.startTime,
              endTime: b.endTime,
              slot: {
                slotNumber: db.slots.find((s) => s.id === b.slotId)?.slotNumber || '',
              },
            })),
        }))
      );
    }

    if (method === 'PUT' && /^\/admin\/users\/[^/]+\/block$/.test(path)) {
      const id = path.split('/')[3];
      const target = db.users.find((u) => u.id === id);
      if (!target) fail(404, 'User not found.');
      if (target.role === 'ADMIN') fail(400, 'Cannot block an admin.');
      target.isBlocked = !target.isBlocked;
      saveDb(db);
      return ok(sanitizeUser(target));
    }

    if (method === 'GET' && (path === '/admin/reports' || path === '/admin/analytics')) {
      const totalRevenue = db.bookings
        .filter((b) => b.status !== 'CANCELLED' && b.status !== 'EXPIRED')
        .reduce((s, b) => s + b.totalAmount, 0);
      return ok({
        range: { startDate: params.startDate || '2026-12-01', endDate: params.endDate || '2026-12-14' },
        summary: {
          totalBookings: db.bookings.length,
          dailyBookings: db.bookings.length,
          weeklyBookings: db.bookings.length,
          monthlyBookings: db.bookings.length,
          completedBookings: db.bookings.filter((b) => b.status === 'COMPLETED').length,
          cancelledBookings: db.bookings.filter((b) => b.status === 'CANCELLED').length,
          expiredBookings: db.bookings.filter((b) => b.status === 'EXPIRED').length,
          activeBookings: db.bookings.filter((b) => b.status === 'ACTIVE').length,
          confirmedBookings: db.bookings.filter((b) => b.status === 'CONFIRMED').length,
          occupancyRate: 44,
          totalRevenue,
        },
        popularZones: db.zones.map((z) => ({
          name: z.name,
          code: z.code,
          bookings: db.bookings.filter((b) => db.slots.find((s) => s.id === b.slotId)?.zoneId === z.id).length,
        })),
        peakUsageHours: [
          { hour: '08:00', bookings: 2 },
          { hour: '10:00', bookings: 4 },
          { hour: '12:00', bookings: 3 },
          { hour: '14:00', bookings: 5 },
          { hour: '16:00', bookings: 2 },
        ],
        dailySeries: [
          { date: new Date().toISOString().slice(0, 10), total: db.bookings.length, completed: db.bookings.filter((b) => b.status === 'COMPLETED').length, cancelled: db.bookings.filter((b) => b.status === 'CANCELLED').length },
        ],
      });
    }
  }

  fail(404, `Route ${method} ${path} not found`);
}
