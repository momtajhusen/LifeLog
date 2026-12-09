import { Router } from 'express';
import * as activityController from '../controllers/activityController.js';
import { requireAuth } from '../middleware/auth.js';

export const activityRouter = Router();

activityRouter.use(requireAuth);

activityRouter.get('/', activityController.listActivity);
activityRouter.post('/', activityController.createActivity);
activityRouter.patch('/read-all', activityController.markAllRead);
activityRouter.patch('/:id/read', activityController.markRead);
