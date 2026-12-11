import { Router } from 'express';
import {
  createEndpoint,
  deleteEndpoint,
  getEndpoint,
  listEndpoints,
  probeEndpoint,
  updateEndpoint
} from '../controllers/endpointController.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { validateQuery } from '../middleware/validateQuery.js';

const router = Router();

router.route('/')
  .get(validateQuery({ enums: { environment: ['prod', 'staging', 'dev'] } }), listEndpoints)
  .post(createEndpoint);

router.post('/:id/probe', validateObjectId(), probeEndpoint);
router.route('/:id')
  .all(validateObjectId())
  .get(getEndpoint)
  .put(updateEndpoint)
  .patch(updateEndpoint)
  .delete(deleteEndpoint);

export default router;
