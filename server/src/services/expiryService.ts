import { BookingStatus, SlotStatus } from '@prisma/client';
import { prisma } from '../utils/prisma';

const GRACE_PERIOD_MS = 15 * 60 * 1000; // 15 minutes

/**
 * Synchronizes a single parking slot's live status based on its bookings,
 * preserving MAINTENANCE status if set by an admin.
 */
export async function syncSlotStatus(slotId: string) {
  const slot = await prisma.parkingSlot.findUnique({
    where: { id: slotId },
  });

  if (!slot || slot.status === SlotStatus.MAINTENANCE) {
    return slot;
  }

  const now = new Date();
  const sixHoursLater = new Date(now.getTime() + 6 * 60 * 60 * 1000);

  const activeBooking = await prisma.booking.findFirst({
    where: {
      slotId,
      status: BookingStatus.ACTIVE,
    },
  });

  if (activeBooking) {
    if (slot.status !== SlotStatus.OCCUPIED) {
      return prisma.parkingSlot.update({
        where: { id: slotId },
        data: { status: SlotStatus.OCCUPIED },
      });
    }
    return slot;
  }

  const upcomingOrCurrentReserved = await prisma.booking.findFirst({
    where: {
      slotId,
      status: { in: [BookingStatus.CONFIRMED, BookingStatus.PENDING] },
      endTime: { gt: now },
      startTime: { lte: sixHoursLater },
    },
  });

  const targetStatus = upcomingOrCurrentReserved
    ? SlotStatus.RESERVED
    : SlotStatus.AVAILABLE;

  if (slot.status !== targetStatus) {
    return prisma.parkingSlot.update({
      where: { id: slotId },
      data: { status: targetStatus },
    });
  }

  return slot;
}

/**
 * Automatically expires PENDING or CONFIRMED bookings that were not checked into
 * within 15 minutes of their scheduled startTime. Never expires ACTIVE bookings.
 */
export async function expireOverdueBookings(): Promise<number> {
  const cutoff = new Date(Date.now() - GRACE_PERIOD_MS);

  const overdueBookings = await prisma.booking.findMany({
    where: {
      status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
      checkInTime: null,
      startTime: { lt: cutoff },
    },
    include: {
      slot: true,
    },
  });

  if (overdueBookings.length === 0) {
    return 0;
  }

  const affectedSlotIds = new Set<string>();

  for (const booking of overdueBookings) {
    await prisma.$transaction(async (tx) => {
      const updated = await tx.booking.updateMany({
        where: {
          id: booking.id,
          status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
          checkInTime: null,
        },
        data: {
          status: BookingStatus.EXPIRED,
        },
      });

      if (updated.count > 0) {
        await tx.parkingLog.create({
          data: {
            bookingId: booking.id,
            slotId: booking.slotId,
            eventType: 'EXPIRED',
            notes: `Auto-expired: no check-in within 15 minutes of start time for bay ${booking.slot.slotNumber}`,
          },
        });
        affectedSlotIds.add(booking.slotId);
      }
    });
  }

  for (const slotId of affectedSlotIds) {
    await syncSlotStatus(slotId);
  }

  return affectedSlotIds.size;
}

let expiryTimer: NodeJS.Timeout | null = null;

export function startBookingExpiryJob() {
  if (expiryTimer) return;
  expireOverdueBookings().catch((err) =>
    console.error('Initial booking expiry check failed:', err)
  );
  expiryTimer = setInterval(() => {
    expireOverdueBookings().catch((err) =>
      console.error('Scheduled booking expiry check failed:', err)
    );
  }, 60 * 1000);
}

export function stopBookingExpiryJob() {
  if (expiryTimer) {
    clearInterval(expiryTimer);
    expiryTimer = null;
  }
}
