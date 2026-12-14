import { Response } from 'express';
import { BookingStatus } from '@prisma/client';
import { AuthenticatedRequest } from '../middleware/auth';
import {
  cancelBooking,
  checkInBooking,
  checkOutBooking,
  createBooking,
  generateQrDataUrl,
} from '../services/bookingService';
import { expireOverdueBookings } from '../services/expiryService';
import { AppError, asyncHandler } from '../utils/errors';
import { prisma } from '../utils/prisma';
import { sendSuccess } from '../utils/response';
import { createBookingSchema } from '../validators/schemas';

export const createUserBooking = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const input = createBookingSchema.parse(req.body);
    const startDate = new Date(input.startTime);
    const endDate = input.endTime
      ? new Date(input.endTime)
      : new Date(startDate.getTime() + (input.durationHours ?? 2) * 60 * 60 * 1000);

    const booking = await createBooking({
      userId: req.user!.id,
      slotId: input.slotId,
      vehicleId: input.vehicleId,
      startTime: startDate,
      endTime: endDate,
      durationHours: input.durationHours,
      notes: input.notes,
    });

    return sendSuccess(
      res,
      booking,
      'Parking bay reserved successfully.',
      201
    );
  }
);

export const getMyBookings = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    await expireOverdueBookings();

    const { status } = req.query;

    const bookings = await prisma.booking.findMany({
      where: {
        userId: req.user!.id,
        ...(status && typeof status === 'string' && status !== 'ALL'
          ? { status: status as BookingStatus }
          : {}),
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
        vehicle: true,
        slot: {
          include: {
            zone: {
              select: { id: true, code: true, name: true, location: true, zoneType: true },
            },
          },
        },
      },
      orderBy: { startTime: 'desc' },
    });

    const enriched = await Promise.all(
      bookings.map(async (b) => ({
        ...b,
        qrDataUrl: await generateQrDataUrl(b.qrCodeData),
      }))
    );

    return sendSuccess(res, enriched);
  }
);

export const getBookingById = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    await expireOverdueBookings();

    const id = req.params.id as string;
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
        vehicle: true,
        slot: {
          include: {
            zone: true,
          },
        },
        logs: {
          orderBy: { eventTime: 'desc' },
        },
      },
    });

    if (!booking) {
      throw new AppError('Booking not found.', 404);
    }

    if (req.user!.role !== 'ADMIN' && booking.userId !== req.user!.id) {
      throw new AppError(
        'Access denied. You cannot view another user’s booking.',
        403
      );
    }

    const qrDataUrl = await generateQrDataUrl(booking.qrCodeData);
    return sendSuccess(res, { ...booking, qrDataUrl });
  }
);

export const cancelUserBooking = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const id = req.params.id as string;
    const updated = await cancelBooking(id, {
      id: req.user!.id,
      role: req.user!.role,
    });

    return sendSuccess(res, updated, 'Booking cancelled and bay released.');
  }
);

export const simulateUserCheckIn = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const id = req.params.id as string;
    const updated = await checkInBooking(id, {
      id: req.user!.id,
      role: req.user!.role,
    });

    return sendSuccess(res, updated, 'Arrival check-in confirmed. Gate opened!');
  }
);

export const userExitAndPay = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const id = req.params.id as string;
    const updated = await checkOutBooking(id, {
      id: req.user!.id,
      role: req.user!.role,
    });

    return sendSuccess(res, updated, 'Payment settled and bay released.');
  }
);
