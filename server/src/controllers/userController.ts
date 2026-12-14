import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { AuthenticatedRequest } from '../middleware/auth';
import { AppError, asyncHandler } from '../utils/errors';
import { prisma } from '../utils/prisma';
import { sendSuccess } from '../utils/response';
import { changePasswordSchema, updateProfileSchema } from '../validators/schemas';

export const getProfile = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isBlocked: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: { vehicles: true, bookings: true },
        },
      },
    });

    if (!user) {
      throw new AppError('User profile not found.', 404);
    }

    return sendSuccess(res, user);
  }
);

export const updateProfile = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const input = updateProfileSchema.parse(req.body);

    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        name: input.name,
        phone: input.phone,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isBlocked: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return sendSuccess(res, updated, 'Profile updated successfully.');
  }
);

export const changePassword = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const input = changePasswordSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
    });

    if (!user) {
      throw new AppError('User not found.', 404);
    }

    const matches = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!matches) {
      throw new AppError('Current password is incorrect.', 400);
    }

    const sameAsOld = await bcrypt.compare(input.newPassword, user.passwordHash);
    if (sameAsOld) {
      throw new AppError('New password must be different from your current password.', 400);
    }

    const newHash = await bcrypt.hash(input.newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash },
    });

    return sendSuccess(res, null, 'Password updated successfully.');
  }
);
