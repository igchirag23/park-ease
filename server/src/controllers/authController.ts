import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { AuthenticatedRequest } from '../middleware/auth';
import { AppError, asyncHandler } from '../utils/errors';
import { signToken } from '../utils/jwt';
import { prisma } from '../utils/prisma';
import { sendSuccess } from '../utils/response';
import { loginSchema, registerSchema } from '../validators/schemas';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const input = registerSchema.parse(req.body);

  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      phone: input.phone,
      passwordHash,
      role: 'USER',
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isBlocked: true,
      createdAt: true,
    },
  });

  const token = signToken({
    userId: user.id,
    role: user.role,
    email: user.email,
  });

  return sendSuccess(
    res,
    { token, user },
    'Registration successful. Welcome to ParkEase!',
    201
  );
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const input = loginSchema.parse(req.body);

  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!isValid) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (user.isBlocked) {
    throw new AppError(
      'Your account has been blocked by an administrator.',
      403
    );
  }

  const token = signToken({
    userId: user.id,
    role: user.role,
    email: user.email,
  });

  return sendSuccess(
    res,
    {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isBlocked: user.isBlocked,
        createdAt: user.createdAt,
      },
    },
    'Logged in successfully.'
  );
});

export const getMe = asyncHandler(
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
      },
    });

    if (!user) {
      throw new AppError('User not found.', 404);
    }

    return sendSuccess(res, { user });
  }
);
