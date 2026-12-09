import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { getEnv } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authRouter } from './routes/auth.js';
import { assetTypesRouter } from './routes/assetTypes.js';
import { assetsRouter } from './routes/assets.js';
import { activityRouter } from './routes/activity.js';
import { documentsRouter } from './routes/documents.js';
import { plansRouter } from './routes/plans.js';
import { pushTokensRouter } from './routes/pushTokens.js';

export function createApp() {
  const app = express();
  const env = getEnv();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: env.NODE_ENV === 'test' ? 10_000 : 300,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.get('/api/v1/health', (_req, res) => {
    res.json({ success: true, data: { status: 'ok', service: 'lifelog-backend' } });
  });

  app.use('/api/v1', apiLimiter);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/asset-types', assetTypesRouter);
  app.use('/api/v1/assets', assetsRouter);
  app.use('/api/v1/notifications', activityRouter);
  app.use('/api/v1/documents', documentsRouter);
  app.use('/api/v1/plans', plansRouter);
  app.use('/api/v1/push-tokens', pushTokensRouter);

  app.use(errorHandler);
  return app;
}
