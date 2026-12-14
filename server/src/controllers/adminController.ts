import { Request, Response } from 'express';
import { BookingStatus, SlotCategory, SlotStatus, VehicleType } from '@prisma/client';
import { AuthenticatedRequest } from '../middleware/auth';
import {
  cancelBooking,
  checkInBooking,
  checkOutBooking,
  generateQrDataUrl,
} from '../services/bookingService';
import { expireOverdueBookings, syncSlotStatus } from '../services/expiryService';
import { AppError, asyncHandler } from '../utils/errors';
import { prisma } from '../utils/prisma';
import { sendSuccess } from '../utils/response';
import { createSlotSchema, updateSlotSchema } from '../validators/schemas';

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatDayLabel(date: Date): string {
  return date.toLocaleDateString('en-US', { weekday: 'short' });
}

export const getAdminDashboard = asyncHandler(async (_req: Request, res: Response) => {
  await expireOverdueBookings();

  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(todayStart.getTime() - 6 * 24 * 60 * 60 * 1000);

  const [
    slots,
    zones,
    bookingsLast7Days,
    allRevenueBookings,
    activeBookingsCount,
    confirmedBookingsCount,
    todayBookingsCount,
    recentLogs,
  ] = await Promise.all([
    prisma.parkingSlot.findMany({
      include: { zone: { select: { id: true, code: true, name: true } } },
    }),
    prisma.parkingZone.findMany({
      orderBy: { code: 'asc' },
      include: { slots: true },
    }),
    prisma.booking.findMany({
      where: { startTime: { gte: sevenDaysAgo } },
      include: {
        vehicle: { select: { vehicleType: true } },
        slot: { select: { zoneId: true } },
      },
    }),
    prisma.booking.findMany({
      where: {
        status: { in: [BookingStatus.ACTIVE, BookingStatus.CONFIRMED, BookingStatus.COMPLETED] },
      },
      select: { totalAmount: true, paymentStatus: true, status: true },
    }),
    prisma.booking.count({ where: { status: BookingStatus.ACTIVE } }),
    prisma.booking.count({ where: { status: BookingStatus.CONFIRMED } }),
    prisma.booking.count({
      where: {
        startTime: { gte: todayStart, lt: todayEnd },
      },
    }),
    prisma.parkingLog.findMany({
      take: 25,
      orderBy: { eventTime: 'desc' },
      include: {
        booking: {
          select: {
            bookingCode: true,
            user: { select: { name: true } },
            slot: { select: { slotNumber: true } },
          },
        },
        slot: {
          select: { slotNumber: true },
        },
      },
    }),
  ]);

  const totalSlots = slots.length;
  const availableSlots = slots.filter((s) => s.status === 'AVAILABLE').length;
  const reservedSlots = slots.filter((s) => s.status === 'RESERVED').length;
  const occupiedSlots = slots.filter((s) => s.status === 'OCCUPIED').length;
  const maintenanceSlots = slots.filter((s) => s.status === 'MAINTENANCE').length;

  const operationalSlots = totalSlots - maintenanceSlots;
  const occupancyPercentage =
    operationalSlots > 0
      ? Math.round(((occupiedSlots + reservedSlots) / operationalSlots) * 100)
      : 0;

  const sessionRevenue = allRevenueBookings.reduce(
    (sum, b) => sum + b.totalAmount,
    0
  );
  const collectedRevenue = allRevenueBookings
    .filter((b) => b.paymentStatus === 'PAID' || b.status === 'COMPLETED')
    .reduce((sum, b) => sum + b.totalAmount, 0);
  const activePassCount = activeBookingsCount + confirmedBookingsCount;

  // Weekly booking trends (last 7 days)
  const weeklyTrends: Array<{ day: string; date: string; bookings: number; completed: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const dayDate = new Date(todayStart.getTime() - i * 24 * 60 * 60 * 1000);
    const nextDay = new Date(dayDate.getTime() + 24 * 60 * 60 * 1000);
    const dayBookings = bookingsLast7Days.filter(
      (b) => b.startTime >= dayDate && b.startTime < nextDay
    );
    weeklyTrends.push({
      day: formatDayLabel(dayDate),
      date: dayDate.toISOString().slice(0, 10),
      bookings: dayBookings.length,
      completed: dayBookings.filter((b) => b.status === 'COMPLETED').length,
    });
  }

  // Peak parking hours
  const hourCounts = new Map<number, number>();
  for (let h = 8; h <= 20; h += 2) {
    hourCounts.set(h, 0);
  }
  for (const b of bookingsLast7Days) {
    const hour = b.startTime.getHours();
    const bucket = Math.min(20, Math.max(8, Math.floor(hour / 2) * 2));
    hourCounts.set(bucket, (hourCounts.get(bucket) ?? 0) + 1);
  }
  const peakHours = Array.from(hourCounts.entries()).map(([hour, count]) => ({
    hour: `${hour.toString().padStart(2, '0')}:00`,
    bookings: count,
  }));

  // Vehicle distribution
  const vehicleCounts: Record<string, number> = { CAR: 0, BIKE: 0, EV: 0 };
  for (const b of bookingsLast7Days) {
    vehicleCounts[b.vehicle.vehicleType] = (vehicleCounts[b.vehicle.vehicleType] ?? 0) + 1;
  }
  const vehicleDistribution = Object.entries(vehicleCounts).map(([type, count]) => ({
    name: type,
    value: count,
  }));

  // Zone utilization
  const zoneUtilization = zones.map((z) => {
    const total = z.slots.length;
    const used = z.slots.filter(
      (s) => s.status === 'OCCUPIED' || s.status === 'RESERVED'
    ).length;
    const available = z.slots.filter((s) => s.status === 'AVAILABLE').length;
    const maintenance = z.slots.filter((s) => s.status === 'MAINTENANCE').length;
    const utilization = total > 0 ? Math.round((used / total) * 100) : 0;

    return {
      id: z.id,
      code: z.code,
      name: z.name,
      total,
      used,
      available,
      maintenance,
      utilization,
    };
  });

  return sendSuccess(res, {
    stats: {
      totalSlots,
      availableSlots,
      reservedSlots,
      occupiedSlots,
      maintenanceSlots,
      totalBookingsToday: todayBookingsCount,
      activeSessions: activeBookingsCount,
      activePassCount,
      occupancyPercentage,
      sessionRevenue,
      collectedRevenue,
    },
    charts: {
      weeklyTrends,
      peakHours,
      vehicleDistribution,
      zoneUtilization,
    },
    recentLogs,
  });
});

export const getAdminBookings = asyncHandler(async (req: Request, res: Response) => {
  await expireOverdueBookings();

  const { status, search, zoneId, date } = req.query;

  let dateFilter = {};
  if (date && typeof date === 'string') {
    const start = new Date(`${date}T00:00:00`);
    const end = new Date(`${date}T23:59:59.999`);
    if (!Number.isNaN(start.getTime())) {
      dateFilter = { startTime: { gte: start, lte: end } };
    }
  }

  const bookings = await prisma.booking.findMany({
    where: {
      ...(status && typeof status === 'string' && status !== 'ALL'
        ? { status: status as BookingStatus }
        : {}),
      ...(zoneId && typeof zoneId === 'string' && zoneId !== 'ALL'
        ? { slot: { zoneId } }
        : {}),
      ...dateFilter,
      ...(search && typeof search === 'string' && search.trim()
        ? {
            OR: [
              { bookingCode: { contains: search.trim() } },
              { entryPin: { contains: search.trim() } },
              { user: { name: { contains: search.trim() } } },
              { user: { email: { contains: search.trim() } } },
              { vehicle: { registrationNumber: { contains: search.trim() } } },
              { slot: { slotNumber: { contains: search.trim() } } },
            ],
          }
        : {}),
    },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      vehicle: true,
      slot: { include: { zone: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return sendSuccess(res, bookings);
});

export const verifyBookingByCode = asyncHandler(async (req: Request, res: Response) => {
  await expireOverdueBookings();

  const rawCode = (req.params.code as string).trim();
  let lookupCode = rawCode;

  if (rawCode.startsWith('{')) {
    try {
      const parsed = JSON.parse(rawCode) as { bookingCode?: string };
      if (parsed.bookingCode) {
        lookupCode = parsed.bookingCode;
      }
    } catch {
      // keep rawCode
    }
  }

  const normalized = lookupCode.toUpperCase();

  // First try exact bookingCode / ID / entryPin match, then license plate match (prioritizing ACTIVE/CONFIRMED)
  let booking = await prisma.booking.findFirst({
    where: {
      OR: [
        { bookingCode: normalized },
        { id: lookupCode },
      ],
    },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      vehicle: true,
      slot: { include: { zone: true } },
      logs: { orderBy: { eventTime: 'desc' } },
    },
  });

  if (!booking) {
    const plateMatches = await prisma.booking.findMany({
      where: {
        vehicle: {
          registrationNumber: { contains: normalized.replace(/\s+/g, '-') },
        },
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        vehicle: true,
        slot: { include: { zone: true } },
        logs: { orderBy: { eventTime: 'desc' } },
      },
      orderBy: { startTime: 'desc' },
    });

    const fallbackPlateMatches =
      plateMatches.length > 0
        ? plateMatches
        : await prisma.booking.findMany({
            where: {
              vehicle: {
                registrationNumber: { contains: normalized },
              },
            },
            include: {
              user: { select: { id: true, name: true, email: true, phone: true } },
              vehicle: true,
              slot: { include: { zone: true } },
              logs: { orderBy: { eventTime: 'desc' } },
            },
            orderBy: { startTime: 'desc' },
          });

    booking =
      fallbackPlateMatches.find((b) => b.status === 'ACTIVE') ||
      fallbackPlateMatches.find((b) => b.status === 'CONFIRMED') ||
      fallbackPlateMatches[0] ||
      null;
  }

  if (!booking) {
    throw new AppError(
      `No pass found matching Booking ID or License Plate "${lookupCode}".`,
      404
    );
  }

  const qrDataUrl = await generateQrDataUrl(booking.qrCodeData);
  return sendSuccess(res, { ...booking, qrDataUrl });
});

export const adminCheckIn = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const booking = await checkInBooking(id, { id: 'admin', role: 'ADMIN' });
  return sendSuccess(res, booking, 'Barrier opened & vehicle checked in.');
});

export const adminCheckOut = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const booking = await checkOutBooking(id, { id: 'admin', role: 'ADMIN' });
  return sendSuccess(res, booking, 'Session completed & bay released.');
});

export const adminCancelBooking = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const id = req.params.id as string;
    const booking = await cancelBooking(id, {
      id: req.user!.id,
      role: 'ADMIN',
    });
    return sendSuccess(res, booking, 'Booking cancelled by administrator.');
  }
);

export const adminApproveBooking = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const existing = await prisma.booking.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError('Booking not found.', 404);
  }

  if (existing.status !== BookingStatus.PENDING) {
    throw new AppError('Only pending bookings can be approved.', 400);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const b = await tx.booking.update({
      where: { id },
      data: { status: BookingStatus.CONFIRMED },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        vehicle: true,
        slot: { include: { zone: true } },
      },
    });
    await tx.parkingLog.create({
      data: {
        bookingId: id,
        slotId: existing.slotId,
        eventType: 'CONFIRMED',
        notes: 'Approved by administrator',
      },
    });
    return b;
  });

  await syncSlotStatus(existing.slotId);
  return sendSuccess(res, updated, 'Booking approved.');
});

export const adminCreateSlot = asyncHandler(async (req: Request, res: Response) => {
  const input = createSlotSchema.parse(req.body);

  const zone = await prisma.parkingZone.findUnique({ where: { id: input.zoneId } });
  if (!zone) {
    throw new AppError('Selected parking zone does not exist.', 404);
  }

  const slot = await prisma.parkingSlot.create({
    data: {
      slotNumber: input.slotNumber,
      zoneId: input.zoneId,
      wing: input.wing,
      hourlyRate: input.hourlyRate,
      vehicleType: input.vehicleType as VehicleType,
      slotCategory: input.slotCategory as SlotCategory,
      status: input.status as SlotStatus,
      distanceFromEntrance: input.distanceFromEntrance,
    },
    include: { zone: true },
  });

  return sendSuccess(res, slot, `Parking bay ${slot.slotNumber} created.`, 201);
});

export const adminUpdateSlot = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const input = updateSlotSchema.parse(req.body);

  const existing = await prisma.parkingSlot.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Parking bay not found.', 404);
  }

  if (input.zoneId) {
    const zone = await prisma.parkingZone.findUnique({ where: { id: input.zoneId } });
    if (!zone) {
      throw new AppError('Selected parking zone does not exist.', 404);
    }
  }

  if (input.status === 'MAINTENANCE') {
    const activeSession = await prisma.booking.findFirst({
      where: { slotId: id, status: BookingStatus.ACTIVE },
    });
    if (activeSession) {
      throw new AppError(
        'Cannot block a bay for maintenance while a vehicle is actively checked in.',
        400
      );
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const slot = await tx.parkingSlot.update({
      where: { id },
      data: {
        ...(input.slotNumber !== undefined && { slotNumber: input.slotNumber }),
        ...(input.zoneId !== undefined && { zoneId: input.zoneId }),
        ...(input.wing !== undefined && { wing: input.wing }),
        ...(input.hourlyRate !== undefined && { hourlyRate: input.hourlyRate }),
        ...(input.vehicleType !== undefined && {
          vehicleType: input.vehicleType as VehicleType,
        }),
        ...(input.slotCategory !== undefined && {
          slotCategory: input.slotCategory as SlotCategory,
        }),
        ...(input.status !== undefined && { status: input.status as SlotStatus }),
        ...(input.distanceFromEntrance !== undefined && {
          distanceFromEntrance: input.distanceFromEntrance,
        }),
      },
      include: { zone: true },
    });

    if (input.status && input.status !== existing.status) {
      if (input.status === 'MAINTENANCE') {
        await tx.parkingLog.create({
          data: {
            slotId: id,
            eventType: 'MAINTENANCE_BLOCKED',
            notes: `Bay ${slot.slotNumber} locked for maintenance by admin`,
          },
        });
      } else if (existing.status === 'MAINTENANCE') {
        await tx.parkingLog.create({
          data: {
            slotId: id,
            eventType: 'MAINTENANCE_UNBLOCKED',
            notes: `Bay ${slot.slotNumber} unblocked and restored to ${input.status}`,
          },
        });
      }
    }

    return slot;
  });

  return sendSuccess(res, updated, `Bay ${updated.slotNumber} updated.`);
});

export const adminDeleteSlot = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params.id as string;

  const existing = await prisma.parkingSlot.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Parking bay not found.', 404);
  }

  const activeBooking = await prisma.booking.findFirst({
    where: {
      slotId: id,
      status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.ACTIVE] },
    },
  });

  if (activeBooking) {
    throw new AppError(
      'Cannot delete a bay with active or upcoming reservations.',
      400
    );
  }

  await prisma.parkingSlot.delete({ where: { id } });
  return sendSuccess(res, null, `Bay ${existing.slotNumber} deleted.`);
});

export const getAdminUsers = asyncHandler(async (req: Request, res: Response) => {
  const { search } = req.query;

  const users = await prisma.user.findMany({
    where:
      search && typeof search === 'string' && search.trim()
        ? {
            OR: [
              { name: { contains: search.trim() } },
              { email: { contains: search.trim() } },
              { phone: { contains: search.trim() } },
            ],
          }
        : undefined,
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isBlocked: true,
      createdAt: true,
      _count: {
        select: { vehicles: true, bookings: true },
      },
      bookings: {
        take: 5,
        orderBy: { startTime: 'desc' },
        select: {
          id: true,
          bookingCode: true,
          status: true,
          totalAmount: true,
          startTime: true,
          endTime: true,
          slot: { select: { slotNumber: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return sendSuccess(res, users);
});

export const toggleBlockUser = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const id = req.params.id as string;

    if (id === req.user!.id) {
      throw new AppError('You cannot block your own administrator account.', 400);
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new AppError('User not found.', 404);
    }

    if (user.role === 'ADMIN') {
      throw new AppError('Cannot block another administrator account.', 400);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { isBlocked: !user.isBlocked },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isBlocked: true,
      },
    });

    return sendSuccess(
      res,
      updated,
      updated.isBlocked
        ? `${updated.name} has been blocked.`
        : `${updated.name} has been unblocked.`
    );
  }
);

export const getAdminAnalytics = asyncHandler(async (req: Request, res: Response) => {
  return getAdminReports(req, res, () => {});
});

export const getAdminReports = asyncHandler(async (req: Request, res: Response) => {
  await expireOverdueBookings();

  const { startDate, endDate } = req.query;
  const now = new Date();

  const from =
    typeof startDate === 'string' && startDate
      ? new Date(`${startDate}T00:00:00`)
      : new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const to =
    typeof endDate === 'string' && endDate
      ? new Date(`${endDate}T23:59:59.999`)
      : new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [bookings, zones, slots] = await Promise.all([
    prisma.booking.findMany({
      where: {
        startTime: { gte: from, lte: to },
      },
      include: {
        vehicle: { select: { vehicleType: true } },
        slot: {
          include: {
            zone: { select: { id: true, code: true, name: true } },
          },
        },
      },
      orderBy: { startTime: 'asc' },
    }),
    prisma.parkingZone.findMany({ orderBy: { code: 'asc' } }),
    prisma.parkingSlot.findMany(),
  ]);

  const todayStart = startOfDay(now);
  const weekStart = new Date(todayStart.getTime() - 7 * 24 * 60 * 60 * 1000);
  const monthStart = new Date(todayStart.getTime() - 30 * 24 * 60 * 60 * 1000);

  const dailyBookings = bookings.filter((b) => b.startTime >= todayStart).length;
  const weeklyBookings = bookings.filter((b) => b.startTime >= weekStart).length;
  const monthlyBookings = bookings.filter((b) => b.startTime >= monthStart).length;

  const completedBookings = bookings.filter((b) => b.status === 'COMPLETED').length;
  const cancelledBookings = bookings.filter((b) => b.status === 'CANCELLED').length;
  const expiredBookings = bookings.filter((b) => b.status === 'EXPIRED').length;
  const activeBookings = bookings.filter((b) => b.status === 'ACTIVE').length;
  const confirmedBookings = bookings.filter((b) => b.status === 'CONFIRMED').length;

  const totalRevenue = bookings
    .filter((b) => b.status !== 'CANCELLED' && b.status !== 'EXPIRED')
    .reduce((sum, b) => sum + b.totalAmount, 0);

  const operationalSlots = slots.filter((s) => s.status !== 'MAINTENANCE').length;
  const currentInUse = slots.filter(
    (s) => s.status === 'OCCUPIED' || s.status === 'RESERVED'
  ).length;
  const occupancyRate =
    operationalSlots > 0 ? Math.round((currentInUse / operationalSlots) * 100) : 0;

  const zoneCounts = new Map<string, { name: string; code: string; bookings: number }>();
  for (const z of zones) {
    zoneCounts.set(z.id, { name: z.name, code: z.code, bookings: 0 });
  }
  for (const b of bookings) {
    const entry = zoneCounts.get(b.slot.zoneId);
    if (entry) entry.bookings += 1;
  }
  const popularZones = Array.from(zoneCounts.values()).sort(
    (a, b) => b.bookings - a.bookings
  );

  const hourBuckets = new Map<number, number>();
  for (let h = 6; h <= 22; h++) {
    hourBuckets.set(h, 0);
  }
  for (const b of bookings) {
    const h = b.startTime.getHours();
    const clamped = Math.min(22, Math.max(6, h));
    hourBuckets.set(clamped, (hourBuckets.get(clamped) ?? 0) + 1);
  }
  const peakUsageHours = Array.from(hourBuckets.entries()).map(([hour, count]) => ({
    hour: `${hour.toString().padStart(2, '0')}:00`,
    bookings: count,
  }));

  const dailySeriesMap = new Map<
    string,
    { date: string; total: number; completed: number; cancelled: number }
  >();
  for (const b of bookings) {
    const key = b.startTime.toISOString().slice(0, 10);
    const existing = dailySeriesMap.get(key) ?? {
      date: key,
      total: 0,
      completed: 0,
      cancelled: 0,
    };
    existing.total += 1;
    if (b.status === 'COMPLETED') existing.completed += 1;
    if (b.status === 'CANCELLED') existing.cancelled += 1;
    dailySeriesMap.set(key, existing);
  }
  const dailySeries = Array.from(dailySeriesMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  return sendSuccess(res, {
    range: {
      startDate: from.toISOString().slice(0, 10),
      endDate: to.toISOString().slice(0, 10),
    },
    summary: {
      totalBookings: bookings.length,
      dailyBookings,
      weeklyBookings,
      monthlyBookings,
      completedBookings,
      cancelledBookings,
      expiredBookings,
      activeBookings,
      confirmedBookings,
      occupancyRate,
      totalRevenue,
    },
    popularZones,
    peakUsageHours,
    dailySeries,
  });
});
