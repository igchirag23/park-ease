import { Router } from 'express';
import {
  cancelUserBooking,
  createUserBooking,
  getBookingById,
  getMyBookings,
  simulateUserCheckIn,
  userExitAndPay,
} from '../controllers/bookingController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.post('/', createUserBooking);
router.get('/my', getMyBookings);
router.get('/:id', getBookingById);
router.put('/:id/cancel', cancelUserBooking);
router.put('/:id/check-in', simulateUserCheckIn);
router.put('/:id/exit', userExitAndPay);

export default router;
