import { Request, Response } from 'express';
import { BookingStatus, SlotCategory, SlotStatus, VehicleType } from '@prisma/client';
import { AppError, asyncHandler } from '../utils/errors';
import { prisma } from '../utils/prisma';
import { sendSuccess } from '../utils/response';
import { expireOverdueBookings } from '../services/expiryService';

export const getSlots = asyncHandler(async (req: Request, res: Response) => {
  await expireOverdueBookings();

  const { zoneId, vehicleType, slotCategory, status } = req.query;

  const slots = await prisma.parkingSlot.findMany({
    where: {
      ...(zoneId && typeof zoneId === 'string' ? { zoneId } : {}),
      ...(vehicleType && typeof vehicleType === 'string'
        ? { vehicleType: vehicleType as VehicleType }
        : {}),
      ...(slotCategory && typeof slotCategory === 'string'
        ? { slotCategory: slotCategory as SlotCategory }
        : {}),
      ...(status && typeof status === 'string'
        ? { status: status as SlotStatus }
        : {}),
    },
    include: {
      zone: {
        select: { id: true, code: true, name: true, zoneType: true, location: true },
      },
      bookings: {
        where: {
          status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.ACTIVE] },
          endTime: { gt: new Date() },
        },
        select: {
          id: true,
          startTime: true,
          endTime: true,
          status: true,
        },
        orderBy: { startTime: 'asc' },
      },
    },
    orderBy: [{ zone: { code: 'asc' } }, { slotNumber: 'asc' }],
  });

  return sendSuccess(res, slots);
});

export const getAvailableSlots = asyncHandler(async (req: Request, res: Response) => {
  await expireOverdueBookings();

  const { zoneId, vehicleType, slotCategory, startTime, endTime } = req.query;

  const parsedStart =
    typeof startTime === 'string' && startTime ? new Date(startTime) : null;
  const parsedEnd =
    typeof endTime === 'string' && endTime ? new Date(endTime) : null;

  if (parsedStart && parsedEnd && parsedStart >= parsedEnd) {
    throw new AppError('Start time must be before end time.', 400);
  }

  const slots = await prisma.parkingSlot.findMany({
    where: {
      ...(zoneId && typeof zoneId === 'string' ? { zoneId } : {}),
      ...(vehicleType && typeof vehicleType === 'string'
        ? { vehicleType: vehicleType as VehicleType }
        : {}),
      ...(slotCategory && typeof slotCategory === 'string'
        ? { slotCategory: slotCategory as SlotCategory }
        : {}),
      ...(!parsedStart || !parsedEnd
        ? { status: SlotStatus.AVAILABLE }
        : {
            status: { not: SlotStatus.MAINTENANCE },
            bookings: {
              none: {
                status: {
                  in: [BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.ACTIVE],
                },
                AND: [
                  { startTime: { lt: parsedEnd } },
                  { endTime: { gt: parsedStart } },
                ],
              },
            },
          }),
    },
    include: {
      zone: {
        select: { id: true, code: true, name: true, zoneType: true, location: true },
      },
    },
    orderBy: [{ zone: { code: 'asc' } }, { slotNumber: 'asc' }],
  });

  return sendSuccess(res, slots);
});

export const getSlotById = asyncHandler(async (req: Request, res: Response) => {
  await expireOverdueBookings();

  const id = req.params.id as string;
  const slot = await prisma.parkingSlot.findUnique({
    where: { id },
    include: {
      zone: true,
      bookings: {
        where: {
          status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.ACTIVE] },
          endTime: { gt: new Date() },
        },
        select: {
          startTime: true,
          endTime: true,
          status: true,
        },
        orderBy: { startTime: 'asc' },
      },
    },
  });

  if (!slot) {
    throw new AppError('Parking slot not found.', 404);
  }

  return sendSuccess(res, slot);
});
