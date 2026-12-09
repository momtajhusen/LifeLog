import { Asset } from '../models/Asset.js';
import { AssetType } from '../models/AssetType.js';
import { REMOVED_ASSET_TYPE_KEYS, SEED_ASSET_TYPES } from './assetTypes.js';

export async function seedAssetTypes(): Promise<{
  upserted: number;
  removed: number;
}> {
  let upserted = 0;
  for (const seed of SEED_ASSET_TYPES) {
    const result = await AssetType.updateOne(
      { key: seed.key },
      {
        $set: {
          name: seed.name,
          description: seed.description,
          icon: seed.icon,
          isSystem: true,
          fields: seed.fields,
        },
        $setOnInsert: { key: seed.key },
      },
      { upsert: true },
    );
    if (result.upsertedCount > 0 || result.modifiedCount > 0) upserted += 1;
  }

  let removed = 0;
  for (const key of REMOVED_ASSET_TYPE_KEYS) {
    const type = await AssetType.findOne({ key });
    if (!type) continue;
    await Asset.deleteMany({ typeKey: key });
    await AssetType.deleteOne({ _id: type._id });
    removed += 1;
  }

  return { upserted, removed };
}
