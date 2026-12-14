import { Router } from 'express';
import {
  getAvailableSlots,
  getSlotById,
  getSlots,
} from '../controllers/slotController';

const router = Router();

router.get('/', getSlots);
router.get('/available', getAvailableSlots);
router.get('/:id', getSlotById);

export default router;
