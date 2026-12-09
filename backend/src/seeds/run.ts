import { connectDb, disconnectDb } from '../config/db.js';
import { SEED_ASSET_TYPES } from './assetTypes.js';
import { seedAssetTypes } from './seedAssetTypes.js';
import { seedDummyData } from './seedDummyData.js';

async function main() {
  await connectDb();
  const types = await seedAssetTypes();
  // eslint-disable-next-line no-console
  console.log(
    `Seeded ${types.upserted} asset types (${SEED_ASSET_TYPES.length} defined)` +
      (types.removed ? `, removed ${types.removed} obsolete` : '') +
      '.',
  );

  const demo = await seedDummyData();
  // eslint-disable-next-line no-console
  console.log(
    `Dummy data: ${demo.assets} assets, ${demo.documents} documents, ${demo.plans} plans (user ${demo.userId}).`,
  );

  await disconnectDb();
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err instanceof Error ? err.message : 'Seed failed');
  process.exit(1);
});
