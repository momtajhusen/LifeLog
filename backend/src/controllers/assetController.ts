import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import { Asset } from '../models/Asset.js';
import { AssetType } from '../models/AssetType.js';
import {
  decryptCustomValues,
  encryptCustomValues,
  validateCustomValues,
} from '../services/customValues.js';
import { recordActivity } from '../services/activityLog.js';
import { notifyAssetAdded } from '../services/notificationService.js';
import {
  deleteDocumentsForAsset,
  syncAssetAttachmentsToDocuments,
} from '../services/syncAssetDocuments.js';
import { AppError } from '../utils/errors.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function parseDate(value?: string): Date | undefined {
  if (!value) return undefined;
  return new Date(value);
}

async function loadType(typeId: string) {
  if (!Types.ObjectId.isValid(typeId)) {
    throw new AppError(400, 'Invalid typeId', 'INVALID_ID');
  }
  const type = await AssetType.findById(typeId);
  if (!type) throw new AppError(404, 'Asset type not found', 'TYPE_NOT_FOUND');
  return type;
}

function serializeAsset(
  asset: Record<string, unknown>,
  fields: Parameters<typeof decryptCustomValues>[0],
) {
  return {
    ...asset,
    id: String(asset._id),
    customValues: decryptCustomValues(fields, asset.customValues as Record<string, unknown>),
  };
}

export const listAssets = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as {
    typeKey?: string;
    typeId?: string;
    status?: string;
    tag?: string;
    owner?: string;
    q?: string;
    page: number;
    limit: number;
  };

  const filter: Record<string, unknown> = {};
  if (query.typeKey) filter.typeKey = query.typeKey;
  if (query.typeId) {
    if (!Types.ObjectId.isValid(query.typeId)) throw new AppError(400, 'Invalid typeId', 'INVALID_ID');
    filter.typeId = query.typeId;
  }
  if (query.status) filter.status = query.status;
  if (query.tag) filter.tags = query.tag;
  if (query.owner) filter['owners.name'] = new RegExp(query.owner, 'i');
  if (query.q) filter.$text = { $search: query.q };

  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    Asset.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(query.limit).lean(),
    Asset.countDocuments(filter),
  ]);

  const typeIds = [...new Set(items.map((a) => String(a.typeId)))];
  const types = await AssetType.find({ _id: { $in: typeIds } }).lean();
  const typeMap = new Map(types.map((t) => [String(t._id), t]));

  const assets = items.map((item) => {
    const type = typeMap.get(String(item.typeId));
    return serializeAsset(item as Record<string, unknown>, type?.fields ?? []);
  });

  res.json({
    success: true,
    data: {
      assets,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        pages: Math.ceil(total / query.limit) || 1,
      },
    },
  });
});

export const getAsset = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) throw new AppError(400, 'Invalid id', 'INVALID_ID');

  const asset = await Asset.findById(id).lean();
  if (!asset) throw new AppError(404, 'Asset not found', 'NOT_FOUND');

  const type = await AssetType.findById(asset.typeId).lean();
  res.json({
    success: true,
    data: {
      asset: serializeAsset(asset as Record<string, unknown>, type?.fields ?? []),
    },
  });
});

export const createAsset = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as {
    name: string;
    typeId: string;
    owners?: Array<{ personId?: string; name: string; sharePercent: number }>;
    acquiredDate?: string;
    acquiredMethod?: string;
    costPaisa?: number;
    currentValuePaisa?: number;
    status?: string;
    papersLocation?: string;
    nominee?: { personId?: string; name: string };
    tags?: string[];
    notes?: string;
    attachments?: Array<{ name: string; mimeType?: string; size?: number; uri?: string }>;
    customValues?: Record<string, unknown>;
  };

  const type = await loadType(body.typeId);
  const owners = body.owners ?? [];
  const shareSum = owners.reduce((s, o) => s + o.sharePercent, 0);
  if (owners.length > 0 && Math.abs(shareSum - 100) > 0.01) {
    throw new AppError(400, 'Owner shares must total 100%', 'INVALID_SHARES');
  }

  const validated = validateCustomValues(type.fields, body.customValues);
  const encrypted = encryptCustomValues(type.fields, validated);

  const created = await Asset.create({
    name: body.name,
    typeId: type._id,
    typeKey: type.key,
    owners,
    acquiredDate: parseDate(body.acquiredDate),
    acquiredMethod: body.acquiredMethod,
    costPaisa: body.costPaisa,
    currentValuePaisa: body.currentValuePaisa,
    status: body.status ?? 'active',
    papersLocation: body.papersLocation,
    nominee: body.nominee,
    tags: body.tags ?? [],
    notes: body.notes,
    attachments: body.attachments ?? [],
    customValues: encrypted,
  });

  void recordActivity({
    userId: req.user!.id,
    category: 'assets',
    action: 'asset.created',
    title: 'Asset created',
    message: `Added “${created.name}” (${type.name}).`,
    entityType: 'asset',
    entityId: String(created._id),
    meta: { typeKey: type.key, status: created.status },
  });

  void notifyAssetAdded({
    userId: req.user!.id,
    assetId: String(created._id),
    name: created.name,
    valuePaisa: created.currentValuePaisa ?? created.costPaisa ?? null,
  });

  if ((created.attachments?.length ?? 0) > 0) {
    await syncAssetAttachmentsToDocuments({
      userId: req.user!.id,
      assetId: created._id,
      assetName: created.name,
      typeKey: created.typeKey,
      attachments: (created.attachments ?? []).map((a) => ({
        name: a.name,
        mimeType: a.mimeType ?? undefined,
        size: a.size ?? undefined,
        uri: a.uri ?? undefined,
      })),
    });
  }

  res.status(201).json({
    success: true,
    data: {
      asset: serializeAsset(created.toObject() as Record<string, unknown>, type.fields),
    },
  });
});

export const updateAsset = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) throw new AppError(400, 'Invalid id', 'INVALID_ID');

  const asset = await Asset.findById(id);
  if (!asset) throw new AppError(404, 'Asset not found', 'NOT_FOUND');

  const type = await loadType(String(asset.typeId));
  const body = req.body as Record<string, unknown>;

  if (body.name !== undefined) asset.name = body.name as string;
  if (body.owners !== undefined) {
    const owners = body.owners as Array<{ sharePercent: number }>;
    const shareSum = owners.reduce((s, o) => s + o.sharePercent, 0);
    if (owners.length > 0 && Math.abs(shareSum - 100) > 0.01) {
      throw new AppError(400, 'Owner shares must total 100%', 'INVALID_SHARES');
    }
    asset.owners = body.owners as typeof asset.owners;
  }
  if (body.acquiredDate !== undefined) asset.acquiredDate = parseDate(body.acquiredDate as string);
  if (body.acquiredMethod !== undefined) asset.acquiredMethod = body.acquiredMethod as typeof asset.acquiredMethod;
  if (body.costPaisa !== undefined) asset.costPaisa = body.costPaisa as number;
  if (body.currentValuePaisa !== undefined) asset.currentValuePaisa = body.currentValuePaisa as number;
  if (body.status !== undefined) asset.status = body.status as typeof asset.status;
  if (body.papersLocation !== undefined) asset.papersLocation = body.papersLocation as string;
  if (body.nominee !== undefined) asset.nominee = body.nominee as typeof asset.nominee;
  if (body.tags !== undefined) asset.tags = body.tags as string[];
  if (body.notes !== undefined) asset.notes = body.notes as string;
  if (body.attachments !== undefined) {
    asset.attachments = body.attachments as typeof asset.attachments;
  }

  if (body.customValues !== undefined) {
    const validated = validateCustomValues(type.fields, body.customValues as Record<string, unknown>);
    asset.customValues = encryptCustomValues(type.fields, validated);
  }

  await asset.save();

  void recordActivity({
    userId: req.user!.id,
    category: 'assets',
    action: 'asset.updated',
    title: 'Asset updated',
    message: `Updated “${asset.name}”.`,
    entityType: 'asset',
    entityId: String(asset._id),
    meta: { typeKey: asset.typeKey, status: asset.status },
  });

  // Photo/PDF on the asset also appear under Documents.
  if (body.attachments !== undefined) {
    await syncAssetAttachmentsToDocuments({
      userId: req.user!.id,
      assetId: asset._id,
      assetName: asset.name,
      typeKey: asset.typeKey,
      attachments: (asset.attachments ?? []).map((a) => ({
        name: a.name,
        mimeType: a.mimeType ?? undefined,
        size: a.size ?? undefined,
        uri: a.uri ?? undefined,
      })),
    });
  }

  res.json({
    success: true,
    data: {
      asset: serializeAsset(asset.toObject() as Record<string, unknown>, type.fields),
    },
  });
});

export const deleteAsset = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) throw new AppError(400, 'Invalid id', 'INVALID_ID');

  const asset = await Asset.findByIdAndDelete(id);
  if (!asset) throw new AppError(404, 'Asset not found', 'NOT_FOUND');

  await deleteDocumentsForAsset(req.user!.id, asset._id);

  void recordActivity({
    userId: req.user!.id,
    category: 'assets',
    action: 'asset.deleted',
    title: 'Asset deleted',
    message: `Removed “${asset.name}”.`,
    entityType: 'asset',
    entityId: String(asset._id),
    meta: { typeKey: asset.typeKey },
  });

  res.json({ success: true, data: { ok: true } });
});
