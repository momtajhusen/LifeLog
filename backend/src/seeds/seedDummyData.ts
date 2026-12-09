import { Types } from 'mongoose';
import { Asset } from '../models/Asset.js';
import { AssetType } from '../models/AssetType.js';
import { Document } from '../models/Document.js';
import { Plan } from '../models/Plan.js';
import { User } from '../models/User.js';
import {
  DEMO_TAG,
  DUMMY_ASSETS,
  DUMMY_DOCUMENTS,
  buildAssetInsert,
} from './dummyData.js';
import { DUMMY_PLANS } from './dummyPlans.js';

export async function seedDummyData(): Promise<{
  assets: number;
  documents: number;
  plans: number;
  userId: string;
}> {
  const user = await User.findOne().sort({ createdAt: 1 });
  if (!user) {
    throw new Error('No user found — register the vault account before seeding dummy data.');
  }

  const types = await AssetType.find({}).lean();
  const typeByKey = new Map(types.map((t) => [t.key, t]));

  // Replace prior demo rows so re-runs stay idempotent.
  await Promise.all([
    Asset.deleteMany({ tags: DEMO_TAG }),
    Document.deleteMany({ userId: user._id, tags: DEMO_TAG }),
    Plan.deleteMany({
      userId: user._id,
      title: { $in: DUMMY_PLANS.map((p) => p.title) },
    }),
  ]);

  const assetDocs = [];
  for (const seed of DUMMY_ASSETS) {
    const type = typeByKey.get(seed.typeKey);
    if (!type) {
      throw new Error(`Missing asset type for key: ${seed.typeKey}`);
    }
    assetDocs.push(
      buildAssetInsert(seed, type._id as Types.ObjectId, type.fields ?? []),
    );
  }
  if (assetDocs.length) {
    await Asset.insertMany(assetDocs);
  }

  const documentDocs = DUMMY_DOCUMENTS.map((d) => ({
    userId: user._id,
    title: d.title,
    category: d.category,
    fileName: d.fileName,
    mimeType: d.mimeType,
    size: d.size,
    uri: `demo://documents/${d.fileName}`,
    notes: d.notes,
    tags: d.tags ?? [DEMO_TAG],
  }));
  if (documentDocs.length) {
    await Document.insertMany(documentDocs);
  }

  const planDocs = DUMMY_PLANS.map((p) => ({
    userId: user._id,
    title: p.title,
    category: p.category,
    destination: p.destination,
    targetPaisa: p.targetPaisa,
    savedPaisa: p.savedPaisa,
    targetDate: p.targetDate,
    status: p.status,
    notes: p.notes,
    contributions: p.contributions,
  }));
  if (planDocs.length) {
    await Plan.insertMany(planDocs);
  }

  return {
    assets: assetDocs.length,
    documents: documentDocs.length,
    plans: planDocs.length,
    userId: String(user._id),
  };
}
