import { Router } from 'express';
import {
  deletePushToken,
  deletePushTokenSchema,
  listPushTokens,
  registerPushToken,
  registerPushTokenSchema,
  sendTestPush,
  testPushSchema,
} from '../controllers/pushTokenController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const pushTokensRouter = Router();

pushTokensRouter.use(requireAuth);
pushTokensRouter.get('/', asyncHandler(listPushTokens));
pushTokensRouter.post(
  '/',
  validate(registerPushTokenSchema),
  asyncHandler(registerPushToken),
);
pushTokensRouter.delete(
  '/',
  validate(deletePushTokenSchema),
  asyncHandler(deletePushToken),
);
pushTokensRouter.post(
  '/test',
  validate(testPushSchema),
  asyncHandler(sendTestPush),
);
