import { Router } from 'express';
import {
  adminApproveBooking,
  adminCancelBooking,
  adminCheckIn,
  adminCheckOut,
  adminCreateSlot,
  adminDeleteSlot,
  adminUpdateSlot,
  getAdminAnalytics,
  getAdminBookings,
  getAdminDashboard,
  getAdminReports,
  getAdminUsers,
  toggleBlockUser,
  verifyBookingByCode,
} from '../controllers/adminController';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.use(authenticate, requireRole('ADMIN'));

router.get('/dashboard', getAdminDashboard);
router.get('/analytics', getAdminAnalytics);
router.get('/reports', getAdminReports);

router.get('/users', getAdminUsers);
router.put('/users/:id/block', toggleBlockUser);

router.post('/slots', adminCreateSlot);
router.put('/slots/:id', adminUpdateSlot);
router.delete('/slots/:id', adminDeleteSlot);

router.get('/bookings', getAdminBookings);
router.get('/bookings/verify/:code', verifyBookingByCode);
router.put('/bookings/:id/approve', adminApproveBooking);
router.put('/bookings/:id/check-in', adminCheckIn);
router.put('/bookings/:id/check-out', adminCheckOut);
router.put('/bookings/:id/cancel', adminCancelBooking);

export default router;
