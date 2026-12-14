import { Router } from 'express';
import {
  getFacilityTelemetry,
  getZoneById,
  getZones,
} from '../controllers/zoneController';

const router = Router();

router.get('/', getZones);
router.get('/telemetry', getFacilityTelemetry);
router.get('/:id', getZoneById);

export default router;
