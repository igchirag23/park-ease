import {
  BookingStatus,
  PrismaClient,
  Role,
  SlotCategory,
  SlotStatus,
  VehicleType,
  ZoneType,
} from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function computeDeterministicPin(code: string): string {
  let hash = 0;
  for (let i = 0; i < code.length; i++) {
    hash = (hash * 31 + code.charCodeAt(i)) % 9000;
  }
  return String(1000 + hash);
}

function hoursFromNow(hours: number): Date {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

function daysAgoAtHour(daysAgo: number, hour: number, minute = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function daysAheadAtHour(daysAhead: number, hour: number, minute = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function main() {
  console.log('Clearing existing database records...');
  await prisma.parkingLog.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.parkingSlot.deleteMany();
  await prisma.parkingZone.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.user.deleteMany();

  console.log('Seeding users...');
  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const userPasswordHash = await bcrypt.hash('User@123', 10);

  const admin = await prisma.user.create({
    data: {
      name: 'Dr. Vikram Mehta',
      email: 'admin@parkease.com',
      phone: '+91 98200 11001',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
  });

  const user1 = await prisma.user.create({
    data: {
      name: 'Rahul Sharma',
      email: 'user@parkease.com',
      phone: '+91 98765 43210',
      passwordHash: userPasswordHash,
      role: Role.USER,
    },
  });

  const user2 = await prisma.user.create({
    data: {
      name: 'Priya Nair',
      email: 'priya.nair@college.edu',
      phone: '+91 98111 22334',
      passwordHash: userPasswordHash,
      role: Role.USER,
    },
  });

  const user3 = await prisma.user.create({
    data: {
      name: 'Arjun Patel',
      email: 'arjun.patel@college.edu',
      phone: '+91 97654 32109',
      passwordHash: userPasswordHash,
      role: Role.USER,
    },
  });

  const user4 = await prisma.user.create({
    data: {
      name: 'Sneha Kulkarni',
      email: 'sneha.k@staff.college.edu',
      phone: '+91 99223 44556',
      passwordHash: userPasswordHash,
      role: Role.USER,
    },
  });

  const user5 = await prisma.user.create({
    data: {
      name: 'Karan Malhotra',
      email: 'karan.visitor@gmail.com',
      phone: '+91 98334 55667',
      passwordHash: userPasswordHash,
      role: Role.USER,
    },
  });

  console.log('Seeding vehicles...');
  const v1 = await prisma.vehicle.create({
    data: {
      userId: user1.id,
      registrationNumber: 'MH-12-AB-1042',
      vehicleType: VehicleType.CAR,
      brand: 'Hyundai',
      model: 'i20 Sportz',
      color: 'Silver',
      isDefault: true,
    },
  });

  const v2 = await prisma.vehicle.create({
    data: {
      userId: user1.id,
      registrationNumber: 'MH-12-EV-8821',
      vehicleType: VehicleType.EV,
      brand: 'Tata',
      model: 'Nexon EV',
      color: 'Teal Blue',
      isDefault: false,
    },
  });

  const v3 = await prisma.vehicle.create({
    data: {
      userId: user1.id,
      registrationNumber: 'MH-12-BK-3304',
      vehicleType: VehicleType.BIKE,
      brand: 'Honda',
      model: 'CB350',
      color: 'Matte Black',
      isDefault: false,
    },
  });

  const v4 = await prisma.vehicle.create({
    data: {
      userId: user2.id,
      registrationNumber: 'MH-14-CD-4490',
      vehicleType: VehicleType.CAR,
      brand: 'Maruti Suzuki',
      model: 'Swift ZXi',
      color: 'Pearl White',
      isDefault: true,
    },
  });

  const v5 = await prisma.vehicle.create({
    data: {
      userId: user3.id,
      registrationNumber: 'KA-01-MN-7732',
      vehicleType: VehicleType.BIKE,
      brand: 'Royal Enfield',
      model: 'Classic 350',
      color: 'Stealth Black',
      isDefault: true,
    },
  });

  const v6 = await prisma.vehicle.create({
    data: {
      userId: user4.id,
      registrationNumber: 'MH-02-ST-5501',
      vehicleType: VehicleType.CAR,
      brand: 'Honda',
      model: 'City ZX',
      color: 'Lunar Silver',
      isDefault: true,
    },
  });

  const v7 = await prisma.vehicle.create({
    data: {
      userId: user4.id,
      registrationNumber: 'MH-02-EV-9012',
      vehicleType: VehicleType.EV,
      brand: 'MG',
      model: 'ZS EV',
      color: 'Red',
      isDefault: false,
    },
  });

  const v8 = await prisma.vehicle.create({
    data: {
      userId: user5.id,
      registrationNumber: 'DL-08-VS-6643',
      vehicleType: VehicleType.CAR,
      brand: 'Kia',
      model: 'Seltos',
      color: 'Graphite',
      isDefault: true,
    },
  });

  console.log('Seeding Level B1 & Level B2 underground zones...');
  const levelB1 = await prisma.parkingZone.create({
    data: {
      code: 'B1',
      name: 'Level B1 – Standard Main Deck & North Wing',
      description: 'Underground Deck 1 featuring Standard Main Deck (₹40/hr) and North Wing (₹50/hr) bays.',
      location: 'Underground Level B1 • Gate Entry Ramp 1',
      zoneType: ZoneType.MAIN,
    },
  });

  const levelB2 = await prisma.parkingZone.create({
    data: {
      code: 'B2',
      name: 'Level B2 – EV Fast-Charging Hub & Compact Eco Zone',
      description: 'Underground Deck 2 with Level-2/DC EV Fast-Charging Hub (₹80/hr) and Compact Eco Zone (₹30/hr).',
      location: 'Underground Level B2 • Lower Ramp',
      zoneType: ZoneType.EV,
    },
  });

  console.log('Seeding 16 underground parking bays (8 on B1, 8 on B2)...');
  const slotsData: Array<{
    slotNumber: string;
    zoneId: string;
    wing: string;
    hourlyRate: number;
    vehicleType: VehicleType;
    slotCategory: SlotCategory;
    status: SlotStatus;
    distanceFromEntrance: number;
  }> = [
    // Level B1: Standard Main Deck (₹40/hr)
    { slotNumber: 'B1-01', zoneId: levelB1.id, wing: 'Main Deck', hourlyRate: 40, vehicleType: VehicleType.CAR, slotCategory: SlotCategory.REGULAR, status: SlotStatus.AVAILABLE, distanceFromEntrance: 12 },
    { slotNumber: 'B1-02', zoneId: levelB1.id, wing: 'Main Deck', hourlyRate: 40, vehicleType: VehicleType.CAR, slotCategory: SlotCategory.REGULAR, status: SlotStatus.OCCUPIED, distanceFromEntrance: 16 },
    { slotNumber: 'B1-03', zoneId: levelB1.id, wing: 'Main Deck', hourlyRate: 40, vehicleType: VehicleType.CAR, slotCategory: SlotCategory.REGULAR, status: SlotStatus.RESERVED, distanceFromEntrance: 20 },
    { slotNumber: 'B1-04', zoneId: levelB1.id, wing: 'Main Deck', hourlyRate: 40, vehicleType: VehicleType.CAR, slotCategory: SlotCategory.REGULAR, status: SlotStatus.AVAILABLE, distanceFromEntrance: 24 },
    // Level B1: North Wing (₹50/hr)
    { slotNumber: 'B1-05', zoneId: levelB1.id, wing: 'North Wing', hourlyRate: 50, vehicleType: VehicleType.CAR, slotCategory: SlotCategory.ACCESSIBLE, status: SlotStatus.AVAILABLE, distanceFromEntrance: 10 },
    { slotNumber: 'B1-06', zoneId: levelB1.id, wing: 'North Wing', hourlyRate: 50, vehicleType: VehicleType.CAR, slotCategory: SlotCategory.STAFF, status: SlotStatus.OCCUPIED, distanceFromEntrance: 14 },
    { slotNumber: 'B1-07', zoneId: levelB1.id, wing: 'North Wing', hourlyRate: 50, vehicleType: VehicleType.CAR, slotCategory: SlotCategory.REGULAR, status: SlotStatus.AVAILABLE, distanceFromEntrance: 18 },
    { slotNumber: 'B1-08', zoneId: levelB1.id, wing: 'North Wing', hourlyRate: 50, vehicleType: VehicleType.CAR, slotCategory: SlotCategory.REGULAR, status: SlotStatus.MAINTENANCE, distanceFromEntrance: 22 },

    // Level B2: EV Fast-Charging Hub (₹80/hr)
    { slotNumber: 'B2-01', zoneId: levelB2.id, wing: 'EV Fast-Charging Hub', hourlyRate: 80, vehicleType: VehicleType.EV, slotCategory: SlotCategory.EV_CHARGING, status: SlotStatus.OCCUPIED, distanceFromEntrance: 15 },
    { slotNumber: 'B2-02', zoneId: levelB2.id, wing: 'EV Fast-Charging Hub', hourlyRate: 80, vehicleType: VehicleType.EV, slotCategory: SlotCategory.EV_CHARGING, status: SlotStatus.RESERVED, distanceFromEntrance: 19 },
    { slotNumber: 'B2-03', zoneId: levelB2.id, wing: 'EV Fast-Charging Hub', hourlyRate: 80, vehicleType: VehicleType.EV, slotCategory: SlotCategory.EV_CHARGING, status: SlotStatus.AVAILABLE, distanceFromEntrance: 23 },
    { slotNumber: 'B2-04', zoneId: levelB2.id, wing: 'EV Fast-Charging Hub', hourlyRate: 80, vehicleType: VehicleType.EV, slotCategory: SlotCategory.EV_CHARGING, status: SlotStatus.AVAILABLE, distanceFromEntrance: 27 },
    // Level B2: Compact Eco Zone (₹30/hr)
    { slotNumber: 'B2-05', zoneId: levelB2.id, wing: 'Compact Eco Zone', hourlyRate: 30, vehicleType: VehicleType.CAR, slotCategory: SlotCategory.COMPACT, status: SlotStatus.AVAILABLE, distanceFromEntrance: 30 },
    { slotNumber: 'B2-06', zoneId: levelB2.id, wing: 'Compact Eco Zone', hourlyRate: 30, vehicleType: VehicleType.CAR, slotCategory: SlotCategory.COMPACT, status: SlotStatus.AVAILABLE, distanceFromEntrance: 34 },
    { slotNumber: 'B2-07', zoneId: levelB2.id, wing: 'Compact Eco Zone', hourlyRate: 30, vehicleType: VehicleType.BIKE, slotCategory: SlotCategory.COMPACT, status: SlotStatus.OCCUPIED, distanceFromEntrance: 38 },
    { slotNumber: 'B2-08', zoneId: levelB2.id, wing: 'Compact Eco Zone', hourlyRate: 30, vehicleType: VehicleType.BIKE, slotCategory: SlotCategory.COMPACT, status: SlotStatus.AVAILABLE, distanceFromEntrance: 42 },
  ];

  const slotMap: Record<string, { id: string; hourlyRate: number; wing: string }> = {};
  for (const s of slotsData) {
    const created = await prisma.parkingSlot.create({ data: s });
    slotMap[created.slotNumber] = {
      id: created.id,
      hourlyRate: created.hourlyRate,
      wing: created.wing,
    };
  }

  // Log initial maintenance lock on B1-08
  await prisma.parkingLog.create({
    data: {
      slotId: slotMap['B1-08'].id,
      eventType: 'MAINTENANCE_BLOCKED',
      eventTime: daysAgoAtHour(0, 7, 30),
      notes: 'Bay B1-08 locked for sensor & epoxy line repainting',
    },
  });

  console.log('Seeding sample bookings with ₹ INR pricing & Gate Entry PINs...');
  const sampleBookings: Array<{
    bookingCode: string;
    userId: string;
    vehicleId: string;
    slotNumber: string;
    startTime: Date;
    endTime: Date;
    durationHours: number;
    paymentStatus: string;
    status: BookingStatus;
    checkInTime?: Date;
    checkOutTime?: Date;
    notes?: string;
  }> = [
    // Active session for demo user (Rahul) on B1-02 (OCCUPIED)
    {
      bookingCode: 'PK-8492',
      userId: user1.id,
      vehicleId: v1.id,
      slotNumber: 'B1-02',
      startTime: hoursFromNow(-1),
      endTime: hoursFromNow(3),
      durationHours: 4,
      paymentStatus: 'PAID',
      status: BookingStatus.ACTIVE,
      checkInTime: hoursFromNow(-0.9),
      notes: 'Main Deck session via FASTag pass',
    },
    // Confirmed upcoming EV reservation for demo user (Rahul) on B2-02 (RESERVED)
    {
      bookingCode: 'PK-8495',
      userId: user1.id,
      vehicleId: v2.id,
      slotNumber: 'B2-02',
      startTime: hoursFromNow(2),
      endTime: hoursFromNow(5),
      durationHours: 3,
      paymentStatus: 'PENDING',
      status: BookingStatus.CONFIRMED,
      notes: 'Level B2 EV fast-charging afternoon slot',
    },
    // Active session for Sneha on B1-06 (OCCUPIED)
    {
      bookingCode: 'PK-8488',
      userId: user4.id,
      vehicleId: v6.id,
      slotNumber: 'B1-06',
      startTime: hoursFromNow(-2),
      endTime: hoursFromNow(3),
      durationHours: 5,
      paymentStatus: 'PAID',
      status: BookingStatus.ACTIVE,
      checkInTime: hoursFromNow(-1.9),
      notes: 'North Wing staff shift',
    },
    // Active EV session for Sneha on B2-01 (OCCUPIED)
    {
      bookingCode: 'PK-8490',
      userId: user4.id,
      vehicleId: v7.id,
      slotNumber: 'B2-01',
      startTime: hoursFromNow(-1),
      endTime: hoursFromNow(2),
      durationHours: 3,
      paymentStatus: 'PAID',
      status: BookingStatus.ACTIVE,
      checkInTime: hoursFromNow(-0.95),
    },
    // Active Bike session for Arjun on B2-07 (OCCUPIED)
    {
      bookingCode: 'PK-8491',
      userId: user3.id,
      vehicleId: v5.id,
      slotNumber: 'B2-07',
      startTime: hoursFromNow(-1.5),
      endTime: hoursFromNow(1.5),
      durationHours: 3,
      paymentStatus: 'PAID',
      status: BookingStatus.ACTIVE,
      checkInTime: hoursFromNow(-1.4),
    },
    // Confirmed upcoming for Priya on B1-03 (RESERVED)
    {
      bookingCode: 'PK-8496',
      userId: user2.id,
      vehicleId: v4.id,
      slotNumber: 'B1-03',
      startTime: hoursFromNow(1),
      endTime: hoursFromNow(4),
      durationHours: 3,
      paymentStatus: 'PENDING',
      status: BookingStatus.CONFIRMED,
    },
    // Future booking tomorrow for Karan on B1-01
    {
      bookingCode: 'PK-8501',
      userId: user5.id,
      vehicleId: v8.id,
      slotNumber: 'B1-01',
      startTime: daysAheadAtHour(1, 10, 0),
      endTime: daysAheadAtHour(1, 13, 0),
      durationHours: 3,
      paymentStatus: 'PENDING',
      status: BookingStatus.CONFIRMED,
    },
    // Completed sessions (contribute to Session Revenue & history)
    {
      bookingCode: 'PK-8410',
      userId: user1.id,
      vehicleId: v1.id,
      slotNumber: 'B1-01',
      startTime: daysAgoAtHour(0, 8, 0),
      endTime: daysAgoAtHour(0, 11, 0),
      durationHours: 3,
      paymentStatus: 'PAID',
      status: BookingStatus.COMPLETED,
      checkInTime: daysAgoAtHour(0, 8, 5),
      checkOutTime: daysAgoAtHour(0, 10, 55),
    },
    {
      bookingCode: 'PK-8402',
      userId: user2.id,
      vehicleId: v4.id,
      slotNumber: 'B1-05',
      startTime: daysAgoAtHour(1, 9, 0),
      endTime: daysAgoAtHour(1, 13, 0),
      durationHours: 4,
      paymentStatus: 'PAID',
      status: BookingStatus.COMPLETED,
      checkInTime: daysAgoAtHour(1, 9, 4),
      checkOutTime: daysAgoAtHour(1, 12, 50),
    },
    {
      bookingCode: 'PK-8395',
      userId: user4.id,
      vehicleId: v7.id,
      slotNumber: 'B2-03',
      startTime: daysAgoAtHour(2, 11, 0),
      endTime: daysAgoAtHour(2, 15, 0),
      durationHours: 4,
      paymentStatus: 'PAID',
      status: BookingStatus.COMPLETED,
      checkInTime: daysAgoAtHour(2, 11, 6),
      checkOutTime: daysAgoAtHour(2, 14, 45),
    },
    {
      bookingCode: 'PK-8388',
      userId: user3.id,
      vehicleId: v5.id,
      slotNumber: 'B2-08',
      startTime: daysAgoAtHour(3, 14, 0),
      endTime: daysAgoAtHour(3, 16, 0),
      durationHours: 2,
      paymentStatus: 'PAID',
      status: BookingStatus.COMPLETED,
      checkInTime: daysAgoAtHour(3, 14, 3),
      checkOutTime: daysAgoAtHour(3, 15, 50),
    },
    // Cancelled & Expired samples
    {
      bookingCode: 'PK-8370',
      userId: user1.id,
      vehicleId: v3.id,
      slotNumber: 'B2-08',
      startTime: daysAgoAtHour(2, 16, 0),
      endTime: daysAgoAtHour(2, 18, 0),
      durationHours: 2,
      paymentStatus: 'REFUNDED',
      status: BookingStatus.CANCELLED,
      notes: 'Cancelled prior to arrival',
    },
    {
      bookingCode: 'PK-8365',
      userId: user5.id,
      vehicleId: v8.id,
      slotNumber: 'B1-04',
      startTime: daysAgoAtHour(1, 8, 0),
      endTime: daysAgoAtHour(1, 10, 0),
      durationHours: 2,
      paymentStatus: 'PENDING',
      status: BookingStatus.EXPIRED,
      notes: 'Expired after 15-minute grace window',
    },
  ];

  for (const b of sampleBookings) {
    const slotInfo = slotMap[b.slotNumber];
    const entryPin = computeDeterministicPin(b.bookingCode);
    const totalAmount = slotInfo.hourlyRate * b.durationHours;
    const qrPayload = JSON.stringify({
      bookingCode: b.bookingCode,
      entryPin,
      slotNumber: b.slotNumber,
      wing: slotInfo.wing,
      totalAmount,
      currency: 'INR',
      system: 'PARKEASE',
    });

    const created = await prisma.booking.create({
      data: {
        bookingCode: b.bookingCode,
        entryPin,
        userId: b.userId,
        vehicleId: b.vehicleId,
        slotId: slotInfo.id,
        startTime: b.startTime,
        endTime: b.endTime,
        durationHours: b.durationHours,
        hourlyRate: slotInfo.hourlyRate,
        totalAmount,
        paymentStatus: b.paymentStatus,
        status: b.status,
        qrCodeData: qrPayload,
        notes: b.notes,
        checkInTime: b.checkInTime ?? null,
        checkOutTime: b.checkOutTime ?? null,
      },
    });

    await prisma.parkingLog.create({
      data: {
        bookingId: created.id,
        slotId: slotInfo.id,
        eventType: 'CREATED',
        eventTime: b.startTime,
        notes: `Pass ${b.bookingCode} (PIN ${entryPin}) reserved for ${b.slotNumber} • ₹${totalAmount}`,
      },
    });

    if (b.checkInTime) {
      await prisma.parkingLog.create({
        data: {
          bookingId: created.id,
          slotId: slotInfo.id,
          eventType: 'CHECKED_IN',
          eventTime: b.checkInTime,
          notes: `Gate barrier opened for ${b.bookingCode} at ${b.slotNumber}`,
        },
      });
    }

    if (b.checkOutTime) {
      await prisma.parkingLog.create({
        data: {
          bookingId: created.id,
          slotId: slotInfo.id,
          eventType: 'CHECKED_OUT',
          eventTime: b.checkOutTime,
          notes: `Session completed for ${b.bookingCode} • ₹${totalAmount} settled`,
        },
      });
    }

    if (b.status === BookingStatus.CANCELLED) {
      await prisma.parkingLog.create({
        data: {
          bookingId: created.id,
          slotId: slotInfo.id,
          eventType: 'CANCELLED',
          eventTime: b.startTime,
          notes: `Pass ${b.bookingCode} cancelled • ${b.slotNumber} released`,
        },
      });
    }

    if (b.status === BookingStatus.EXPIRED) {
      await prisma.parkingLog.create({
        data: {
          bookingId: created.id,
          slotId: slotInfo.id,
          eventType: 'EXPIRED',
          eventTime: new Date(b.startTime.getTime() + 15 * 60 * 1000),
          notes: `Pass ${b.bookingCode} auto-expired (15m grace timeout)`,
        },
      });
    }
  }

  console.log(
    `Seeded admin (${admin.email}), 5 users, 8 vehicles, 2 underground levels (B1 & B2), 16 bays, and ${sampleBookings.length} bookings.`
  );
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
