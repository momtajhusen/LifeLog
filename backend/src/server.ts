import { connectDb } from './config/db.js';
import { getEnv } from './config/env.js';
import { createApp } from './app.js';
import { seedAssetTypes } from './seeds/seedAssetTypes.js';

async function boot() {
  const env = getEnv();
  await connectDb();
  await seedAssetTypes();

  const app = createApp();
  app.listen(env.PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`LifeLog API listening on http://localhost:${env.PORT}`);
  });
}

boot().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err instanceof Error ? err.message : 'Failed to start');
  process.exit(1);
});
