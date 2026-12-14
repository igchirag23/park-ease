import { Request, Response } from 'express';
import { BookingStatus } from '@prisma/client';
import { AppError, asyncHandler } from '../utils/errors';
import { prisma } from '../utils/prisma';
import { sendSuccess } from '../utils/response';
import { expireOverdueBookings } from '../services/expiryService';

export const getZones = asyncHandler(async (_req: Request, res: Response) => {
  await expireOverdueBookings();

  const zones = await prisma.parkingZone.findMany({
    orderBy: { code: 'asc' },
    include: {
      slots: {
        select: {
          id: true,
          status: true,
          vehicleType: true,
          hourlyRate: true,
        },
      },
    },
  });

  const formatted = zones.map((zone) => {
    const total = zone.slots.length;
    const available = zone.slots.filter((s) => s.status === 'AVAILABLE').length;
    const reserved = zone.slots.filter((s) => s.status === 'RESERVED').length;
    const occupied = zone.slots.filter((s) => s.status === 'OCCUPIED').length;
    const maintenance = zone.slots.filter((s) => s.status === 'MAINTENANCE').length;

    return {
      id: zone.id,
      code: zone.code,
      name: zone.name,
      description: zone.description,
      location: zone.location,
      zoneType: zone.zoneType,
      createdAt: zone.createdAt,
      stats: { total, available, reserved, occupied, maintenance },
    };
  });

  return sendSuccess(res, formatted);
});

export const getZoneById = asyncHandler(async (req: Request, res: Response) => {
  await expireOverdueBookings();

  const id = req.params.id as string;
  const zone = await prisma.parkingZone.findUnique({
    where: { id },
    include: {
      slots: {
        orderBy: { slotNumber: 'asc' },
      },
    },
  });

  if (!zone) {
    throw new AppError('Parking zone not found.', 404);
  }

  return sendSuccess(res, zone);
});

export const getFacilityTelemetry = asyncHandler(async (_req: Request, res: Response) => {
  await expireOverdueBookings();

  const [slots, revenueBookings] = await Promise.all([
    prisma.parkingSlot.findMany({
      select: { status: true },
    }),
    prisma.booking.findMany({
      where: {
        status: { in: [BookingStatus.ACTIVE, BookingStatus.CONFIRMED, BookingStatus.COMPLETED] },
      },
      select: { totalAmount: true, status: true },
    }),
  ]);

  const totalBays = slots.length;
  const availableNow = slots.filter((s) => s.status === 'AVAILABLE').length;
  const reservedCount = slots.filter((s) => s.status === 'RESERVED').length;
  const parkedCount = slots.filter((s) => s.status === 'OCCUPIED').length;
  const maintenanceCount = slots.filter((s) => s.status === 'MAINTENANCE').length;

  const activePassCount = revenueBookings.filter(
    (b) => b.status === 'ACTIVE' || b.status === 'CONFIRMED'
  ).length;
  const sessionRevenue = revenueBookings.reduce((sum, b) => sum + b.totalAmount, 0);

  return sendSuccess(res, {
    totalBays,
    availableNow,
    reservedCount,
    parkedCount,
    maintenanceCount,
    activePassCount,
    sessionRevenue,
  });
});
