import { BookingStatus, SlotStatus } from '@prisma/client';
import QRCode from 'qrcode';
import { AppError } from '../utils/errors';
import { prisma } from '../utils/prisma';
import { expireOverdueBookings, syncSlotStatus } from './expiryService';

interface CreateBookingInput {
  userId: string;
  slotId: string;
  vehicleId: string;
  startTime: Date;
  endTime: Date;
  durationHours?: number;
  notes?: string;
}

function generateBookingCode(): string {
  const random = Math.floor(1000 + Math.random() * 9000);
  const tick = Date.now().toString().slice(-2);
  return `PK-${random}${tick}`.slice(0, 9);
}

export function computeDeterministicPin(code: string): string {
  let hash = 0;
  for (let i = 0; i < code.length; i++) {
    hash = (hash * 31 + code.charCodeAt(i)) % 9000;
  }
  return String(1000 + hash);
}

export async function generateQrDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: 240,
    margin: 2,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
}

export async function createBooking(input: CreateBookingInput) {
  await expireOverdueBookings();

  const { userId, slotId, vehicleId, startTime, endTime, notes } = input;
  const now = new Date();

  if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
    throw new AppError('Invalid reservation date or time.', 400);
  }

  if (startTime >= endTime) {
    throw new AppError('Booking start time must be before end time.', 400);
  }

  if (startTime.getTime() < now.getTime() - 5 * 60 * 1000) {
    throw new AppError('Cannot create a booking in the past.', 400);
  }

  const durationMinutes = (endTime.getTime() - startTime.getTime()) / (60 * 1000);
  if (durationMinutes < 30) {
    throw new AppError('Minimum booking duration is 30 minutes.', 400);
  }
  if (durationMinutes > 24 * 60) {
    throw new AppError('Maximum booking duration is 24 hours.', 400);
  }

  const durationHours =
    input.durationHours ?? Math.max(1, Math.min(8, Math.ceil(durationMinutes / 60)));

  const booking = await prisma.$transaction(async (tx) => {
    const vehicle = await tx.vehicle.findUnique({
      where: { id: vehicleId },
    });

    if (!vehicle || vehicle.userId !== userId) {
      throw new AppError('Selected vehicle was not found in your account.', 404);
    }

    const slot = await tx.parkingSlot.findUnique({
      where: { id: slotId },
      include: { zone: true },
    });

    if (!slot) {
      throw new AppError('Selected parking bay does not exist.', 404);
    }

    if (slot.status === SlotStatus.MAINTENANCE) {
      throw new AppError(
        `Bay ${slot.slotNumber} is locked for maintenance and cannot be booked.`,
        400
      );
    }

    if (slot.status === SlotStatus.OCCUPIED) {
      const activeSession = await tx.booking.findFirst({
        where: {
          slotId,
          status: BookingStatus.ACTIVE,
        },
      });
      if (
        !activeSession ||
        (startTime < activeSession.endTime && endTime > activeSession.startTime)
      ) {
        throw new AppError(
          `Bay ${slot.slotNumber} is currently occupied and unavailable for this time window.`,
          409
        );
      }
    }

    if (slot.vehicleType !== vehicle.vehicleType) {
      throw new AppError(
        `Vehicle type mismatch: ${vehicle.vehicleType} cannot be parked in a ${slot.vehicleType} bay (${slot.slotNumber}).`,
        400
      );
    }

    // Check for any overlapping booking on this bay
    const conflictingSlotBooking = await tx.booking.findFirst({
      where: {
        slotId,
        status: {
          in: [BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.ACTIVE],
        },
        AND: [{ startTime: { lt: endTime } }, { endTime: { gt: startTime } }],
      },
    });

    if (conflictingSlotBooking) {
      throw new AppError(
        `Bay ${slot.slotNumber} already has a conflicting reservation during the selected time window.`,
        409
      );
    }

    // Prevent duplicate active/overlapping bookings for the same license plate
    const conflictingPlateBooking = await tx.booking.findFirst({
      where: {
        vehicle: {
          registrationNumber: vehicle.registrationNumber,
        },
        status: {
          in: [BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.ACTIVE],
        },
        AND: [{ startTime: { lt: endTime } }, { endTime: { gt: startTime } }],
      },
    });

    if (conflictingPlateBooking) {
      throw new AppError(
        `Vehicle ${vehicle.registrationNumber} already has an active or overlapping reservation (${conflictingPlateBooking.bookingCode}).`,
        409
      );
    }

    const bookingCode = generateBookingCode();
    const entryPin = computeDeterministicPin(bookingCode);
    const hourlyRate = slot.hourlyRate;
    const totalAmount = hourlyRate * durationHours;

    const qrCodeData = JSON.stringify({
      bookingCode,
      entryPin,
      slotNumber: slot.slotNumber,
      zone: slot.zone.code,
      wing: slot.wing,
      vehicle: vehicle.registrationNumber,
      durationHours,
      totalAmount,
      currency: 'INR',
      system: 'PARKEASE',
    });

    const created = await tx.booking.create({
      data: {
        bookingCode,
        entryPin,
        userId,
        vehicleId,
        slotId,
        startTime,
        endTime,
        durationHours,
        hourlyRate,
        totalAmount,
        paymentStatus: 'PENDING',
        status: BookingStatus.CONFIRMED,
        qrCodeData,
        notes,
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        vehicle: true,
        slot: { include: { zone: true } },
      },
    });

    await tx.parkingLog.create({
      data: {
        bookingId: created.id,
        slotId,
        eventType: 'CREATED',
        notes: `Pass ${bookingCode} (PIN ${entryPin}) reserved for ${slot.slotNumber} (${slot.wing}) • ₹${totalAmount}`,
      },
    });

    return created;
  });

  await syncSlotStatus(slotId);
  const qrDataUrl = await generateQrDataUrl(booking.qrCodeData);

  return { ...booking, qrDataUrl };
}

export async function cancelBooking(
  bookingId: string,
  actor: { id: string; role: 'USER' | 'ADMIN' }
) {
  await expireOverdueBookings();

  const existing = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { slot: true },
  });

  if (!existing) {
    throw new AppError('Booking not found.', 404);
  }

  if (actor.role !== 'ADMIN' && existing.userId !== actor.id) {
    throw new AppError('You do not have permission to cancel this booking.', 403);
  }

  if (
    existing.status === BookingStatus.CANCELLED ||
    existing.status === BookingStatus.COMPLETED ||
    existing.status === BookingStatus.EXPIRED
  ) {
    throw new AppError(
      `Booking cannot be cancelled because it is already ${existing.status.toLowerCase()}.`,
      400
    );
  }

  if (actor.role !== 'ADMIN') {
    if (existing.status === BookingStatus.ACTIVE) {
      throw new AppError(
        'Cannot cancel an active checked-in session. Use Exit / Pay instead.',
        400
      );
    }
    if (new Date() >= existing.startTime) {
      throw new AppError(
        'Cancellation window closed: bookings can only be cancelled before their scheduled start time.',
        400
      );
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const b = await tx.booking.update({
      where: { id: bookingId },
      data: {
        status: BookingStatus.CANCELLED,
        paymentStatus: existing.paymentStatus === 'PAID' ? 'REFUNDED' : existing.paymentStatus,
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        vehicle: true,
        slot: { include: { zone: true } },
      },
    });

    await tx.parkingLog.create({
      data: {
        bookingId,
        slotId: existing.slotId,
        eventType: 'CANCELLED',
        notes:
          actor.role === 'ADMIN'
            ? `Pass ${existing.bookingCode} cancelled by admin • ${existing.slot.slotNumber} released`
            : `Pass ${existing.bookingCode} cancelled by driver • ${existing.slot.slotNumber} released`,
      },
    });

    return b;
  });

  await syncSlotStatus(existing.slotId);
  return updated;
}

export async function checkInBooking(
  bookingId: string,
  actor?: { id: string; role: 'USER' | 'ADMIN' }
) {
  await expireOverdueBookings();

  const existing = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { slot: true },
  });

  if (!existing) {
    throw new AppError('Booking not found.', 404);
  }

  if (actor && actor.role !== 'ADMIN' && existing.userId !== actor.id) {
    throw new AppError('You do not have permission to check in this pass.', 403);
  }

  if (existing.checkInTime || existing.status === BookingStatus.ACTIVE) {
    throw new AppError('This booking has already been checked in.', 400);
  }

  if (
    existing.status !== BookingStatus.CONFIRMED &&
    existing.status !== BookingStatus.PENDING
  ) {
    throw new AppError(
      `Cannot check in a booking with status ${existing.status}.`,
      400
    );
  }

  if (existing.slot.status === SlotStatus.MAINTENANCE) {
    throw new AppError(
      `Bay ${existing.slot.slotNumber} is under maintenance and cannot accept check-ins.`,
      400
    );
  }

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    const b = await tx.booking.update({
      where: { id: bookingId },
      data: {
        status: BookingStatus.ACTIVE,
        checkInTime: now,
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        vehicle: true,
        slot: { include: { zone: true } },
      },
    });

    await tx.parkingSlot.update({
      where: { id: existing.slotId },
      data: { status: SlotStatus.OCCUPIED },
    });

    await tx.parkingLog.create({
      data: {
        bookingId,
        slotId: existing.slotId,
        eventType: 'CHECKED_IN',
        eventTime: now,
        notes: `${actor?.role === 'USER' ? 'Driver arrival simulated' : 'Barrier opened by gate operator'} for ${existing.bookingCode} at ${existing.slot.slotNumber}`,
      },
    });

    return b;
  });

  return updated;
}

export async function checkOutBooking(
  bookingId: string,
  actor?: { id: string; role: 'USER' | 'ADMIN' }
) {
  const existing = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { slot: true },
  });

  if (!existing) {
    throw new AppError('Booking not found.', 404);
  }

  if (actor && actor.role !== 'ADMIN' && existing.userId !== actor.id) {
    throw new AppError('You do not have permission to complete this pass.', 403);
  }

  if (existing.status !== BookingStatus.ACTIVE || !existing.checkInTime) {
    throw new AppError(
      'Cannot check out: this booking has not been checked in yet.',
      400
    );
  }

  if (existing.checkOutTime) {
    throw new AppError('This booking has already been checked out.', 400);
  }

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    const b = await tx.booking.update({
      where: { id: bookingId },
      data: {
        status: BookingStatus.COMPLETED,
        paymentStatus: 'PAID',
        checkOutTime: now,
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        vehicle: true,
        slot: { include: { zone: true } },
      },
    });

    await tx.parkingLog.create({
      data: {
        bookingId,
        slotId: existing.slotId,
        eventType: 'CHECKED_OUT',
        eventTime: now,
        notes: `Session completed for ${existing.bookingCode} (${existing.slot.slotNumber}) • ₹${existing.totalAmount} settled`,
      },
    });

    return b;
  });

  await syncSlotStatus(existing.slotId);
  return updated;
}
