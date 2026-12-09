import { Types } from 'mongoose';
import { Document, DOCUMENT_CATEGORIES } from '../models/Document.js';
import { primaryFileFields } from '../utils/documentFiles.js';

type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

type Attachment = {
  name: string;
  mimeType?: string;
  size?: number;
  uri?: string;
};

function categoryForTypeKey(typeKey: string): DocumentCategory {
  switch (typeKey) {
    case 'land_property':
      return 'land';
    case 'vehicle':
      return 'vehicle';
    case 'insurance':
      return 'insurance';
    case 'investment':
      return 'investment';
    case 'gold_silver':
      return 'receipt';
    default:
      return 'other';
  }
}

/**
 * One vault document per asset, with all photo/PDF attachments as `files[]`.
 */
export async function syncAssetAttachmentsToDocuments(opts: {
  userId: string | Types.ObjectId;
  assetId: Types.ObjectId | string;
  assetName: string;
  typeKey: string;
  attachments: Attachment[];
}): Promise<{ upserted: number; removed: number }> {
  const userId = new Types.ObjectId(String(opts.userId));
  const assetId = new Types.ObjectId(String(opts.assetId));
  const category = categoryForTypeKey(opts.typeKey);
  const attachments = (opts.attachments ?? []).filter((a) => a.name?.trim());

  const existing = await Document.find({ userId, assetId });
  let removed = 0;

  if (attachments.length === 0) {
    if (existing.length) {
      await Document.deleteMany({ userId, assetId });
      removed = existing.length;
    }
    return { upserted: 0, removed };
  }

  const files = attachments.map((a) => ({
    name: a.name.trim(),
    mimeType: a.mimeType,
    size: a.size,
    uri: a.uri,
  }));
  const primary = primaryFileFields(files);

  // Prefer a single bundled doc; remove older per-file rows.
  const keep = existing.find((d) => (d.tags ?? []).includes('from-asset')) ?? existing[0];
  const keepId = keep?._id;

  if (existing.length) {
    const del = await Document.deleteMany({
      userId,
      assetId,
      ...(keepId ? { _id: { $ne: keepId } } : {}),
    });
    removed = del.deletedCount ?? 0;
  }

  if (keepId) {
    await Document.updateOne(
      { _id: keepId },
      {
        $set: {
          title: opts.assetName,
          category,
          files,
          ...primary,
          assetId,
          notes: `Linked from asset “${opts.assetName}”.`,
          tags: ['from-asset', opts.typeKey],
        },
      },
    );
  } else {
    await Document.create({
      userId,
      title: opts.assetName,
      category,
      files,
      ...primary,
      assetId,
      notes: `Linked from asset “${opts.assetName}”.`,
      tags: ['from-asset', opts.typeKey],
    });
  }

  return { upserted: 1, removed };
}

export async function deleteDocumentsForAsset(
  userId: string | Types.ObjectId,
  assetId: Types.ObjectId | string,
): Promise<number> {
  const result = await Document.deleteMany({
    userId: new Types.ObjectId(String(userId)),
    assetId: new Types.ObjectId(String(assetId)),
  });
  return result.deletedCount ?? 0;
}
