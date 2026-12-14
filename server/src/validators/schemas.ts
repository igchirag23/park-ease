import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  phone: z
    .string()
    .trim()
    .min(7, 'Phone number must be at least 7 digits')
    .max(20, 'Phone number is too long'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  phone: z.string().trim().min(7, 'Phone number must be at least 7 digits').max(20),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters').max(100),
});

export const vehicleSchema = z.object({
  registrationNumber: z
    .string()
    .trim()
    .min(3, 'Registration number is required')
    .max(20)
    .transform((v) => v.toUpperCase()),
  vehicleType: z.enum(['CAR', 'BIKE', 'EV']),
  brand: z.string().trim().min(1, 'Brand is required').max(50),
  model: z.string().trim().min(1, 'Model is required').max(50),
  color: z.string().trim().min(1, 'Color is required').max(30),
  isDefault: z.boolean().optional().default(false),
});

export const createSlotSchema = z.object({
  slotNumber: z
    .string()
    .trim()
    .min(2, 'Slot number is required')
    .max(12)
    .transform((v) => v.toUpperCase()),
  zoneId: z.string().min(1, 'Parking zone is required'),
  wing: z.string().trim().min(2).max(50).default('Main Deck'),
  hourlyRate: z.coerce.number().int().min(10).max(500).default(40),
  vehicleType: z.enum(['CAR', 'BIKE', 'EV']),
  slotCategory: z
    .enum(['REGULAR', 'COMPACT', 'STAFF', 'VISITOR', 'EV_CHARGING', 'ACCESSIBLE'])
    .default('REGULAR'),
  status: z.enum(['AVAILABLE', 'RESERVED', 'OCCUPIED', 'MAINTENANCE']).default('AVAILABLE'),
  distanceFromEntrance: z.coerce.number().int().min(1).max(1000).default(25),
});

export const updateSlotSchema = createSlotSchema.partial();

export const createBookingSchema = z
  .object({
    slotId: z.string().min(1, 'Parking slot is required'),
    vehicleId: z.string().min(1, 'Vehicle is required'),
    startTime: z.string().datetime({ message: 'Valid start time is required' }),
    endTime: z.string().datetime({ message: 'Valid end time is required' }).optional(),
    durationHours: z.coerce.number().int().min(1).max(8).optional(),
    notes: z.string().trim().max(250).optional(),
  })
  .refine(
    (data) => {
      if (data.endTime) {
        return new Date(data.startTime) < new Date(data.endTime);
      }
      return data.durationHours !== undefined;
    },
    {
      message: 'Provide either a valid endTime after startTime or durationHours (1–8)',
      path: ['endTime'],
    }
  );
