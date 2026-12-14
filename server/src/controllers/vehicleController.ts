import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { AppError, asyncHandler } from '../utils/errors';
import { prisma } from '../utils/prisma';
import { sendSuccess } from '../utils/response';
import { vehicleSchema } from '../validators/schemas';

export const getVehicles = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const vehicles = await prisma.vehicle.findMany({
      where: { userId: req.user!.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });

    return sendSuccess(res, vehicles);
  }
);

export const createVehicle = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const input = vehicleSchema.parse(req.body);
    const userId = req.user!.id;

    const existingCount = await prisma.vehicle.count({ where: { userId } });
    const shouldBeDefault = input.isDefault || existingCount === 0;

    const vehicle = await prisma.$transaction(async (tx) => {
      if (shouldBeDefault) {
        await tx.vehicle.updateMany({
          where: { userId },
          data: { isDefault: false },
        });
      }

      return tx.vehicle.create({
        data: {
          userId,
          registrationNumber: input.registrationNumber,
          vehicleType: input.vehicleType,
          brand: input.brand,
          model: input.model,
          color: input.color,
          isDefault: shouldBeDefault,
        },
      });
    });

    return sendSuccess(res, vehicle, 'Vehicle added successfully.', 201);
  }
);

export const updateVehicle = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const id = req.params.id as string;
    const input = vehicleSchema.partial().parse(req.body);
    const userId = req.user!.id;

    const existing = await prisma.vehicle.findUnique({ where: { id } });
    if (!existing || existing.userId !== userId) {
      throw new AppError('Vehicle not found.', 404);
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (input.isDefault) {
        await tx.vehicle.updateMany({
          where: { userId, id: { not: id } },
          data: { isDefault: false },
        });
      }

      return tx.vehicle.update({
        where: { id },
        data: {
          ...(input.registrationNumber !== undefined && {
            registrationNumber: input.registrationNumber,
          }),
          ...(input.vehicleType !== undefined && { vehicleType: input.vehicleType }),
          ...(input.brand !== undefined && { brand: input.brand }),
          ...(input.model !== undefined && { model: input.model }),
          ...(input.color !== undefined && { color: input.color }),
          ...(input.isDefault !== undefined && { isDefault: input.isDefault }),
        },
      });
    });

    return sendSuccess(res, updated, 'Vehicle updated successfully.');
  }
);

export const deleteVehicle = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const id = req.params.id as string;
    const userId = req.user!.id;

    const existing = await prisma.vehicle.findUnique({ where: { id } });
    if (!existing || existing.userId !== userId) {
      throw new AppError('Vehicle not found.', 404);
    }

    const activeBooking = await prisma.booking.findFirst({
      where: {
        vehicleId: id,
        status: { in: ['PENDING', 'CONFIRMED', 'ACTIVE'] },
      },
    });

    if (activeBooking) {
      throw new AppError(
        'Cannot delete a vehicle with active or upcoming reservations.',
        400
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.vehicle.delete({ where: { id } });

      if (existing.isDefault) {
        const nextVehicle = await tx.vehicle.findFirst({
          where: { userId },
          orderBy: { createdAt: 'desc' },
        });
        if (nextVehicle) {
          await tx.vehicle.update({
            where: { id: nextVehicle.id },
            data: { isDefault: true },
          });
        }
      }
    });

    return sendSuccess(res, null, 'Vehicle deleted successfully.');
  }
);
