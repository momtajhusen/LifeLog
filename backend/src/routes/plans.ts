import { Router } from 'express';
import * as planController from '../controllers/planController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  contributePlanSchema,
  createPlanSchema,
  listPlansQuerySchema,
  updatePlanSchema,
} from '../schemas/plan.js';

export const plansRouter = Router();

plansRouter.use(requireAuth);

plansRouter.get('/', validate(listPlansQuerySchema, 'query'), planController.listPlans);
plansRouter.get('/:id', planController.getPlan);
plansRouter.post('/', validate(createPlanSchema), planController.createPlan);
plansRouter.patch('/:id', validate(updatePlanSchema), planController.updatePlan);
plansRouter.post(
  '/:id/contribute',
  validate(contributePlanSchema),
  planController.contributePlan,
);
plansRouter.delete('/:id', planController.deletePlan);
