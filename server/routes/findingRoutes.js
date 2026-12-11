import { Router } from 'express';
import {
  createFinding,
  deleteFinding,
  getFinding,
  listFindings,
  updateFinding
} from '../controllers/findingController.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { validateQuery } from '../middleware/validateQuery.js';

const router = Router();

router.route('/')
  .get(validateQuery({
    enums: {
      severity: ['Critical', 'High', 'Medium', 'Low'],
      status: ['Open', 'Investigating', 'Resolved']
    },
    objectIds: ['endpointId']
  }), listFindings)
  .post(createFinding);

router.route('/:id')
  .all(validateObjectId())
  .get(getFinding)
  .put(updateFinding)
  .patch(updateFinding)
  .delete(deleteFinding);

export default router;
