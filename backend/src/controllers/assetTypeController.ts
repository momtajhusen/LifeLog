import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import { AssetType } from '../models/AssetType.js';
import { Asset } from '../models/Asset.js';
import { AppError } from '../utils/errors.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listAssetTypes = asyncHandler(async (_req: Request, res: Response) => {
  const types = await AssetType.find().sort({ isSystem: -1, name: 1 }).lean();
  res.json({ success: true, data: { assetTypes: types } });
});

export const getAssetType = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) throw new AppError(400, 'Invalid id', 'INVALID_ID');
  const type = await AssetType.findById(id).lean();
  if (!type) throw new AppError(404, 'Asset type not found', 'NOT_FOUND');
  res.json({ success: true, data: { assetType: type } });
});

export const createAssetType = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as {
    key: string;
    name: string;
    description?: string;
    icon?: string;
    fields: unknown[];
  };
  const existing = await AssetType.findOne({ key: body.key });
  if (existing) throw new AppError(409, 'Asset type key already exists', 'DUPLICATE');

  const created = await AssetType.create({
    ...body,
    isSystem: false,
  });
  res.status(201).json({ success: true, data: { assetType: created } });
});

export const updateAssetType = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) throw new AppError(400, 'Invalid id', 'INVALID_ID');

  const type = await AssetType.findById(id);
  if (!type) throw new AppError(404, 'Asset type not found', 'NOT_FOUND');

  const body = req.body as {
    name?: string;
    description?: string;
    icon?: string;
    fields?: unknown[];
  };

  if (body.name !== undefined) type.name = body.name;
  if (body.description !== undefined) type.description = body.description;
  if (body.icon !== undefined) type.icon = body.icon;
  if (body.fields !== undefined) {
    type.fields = body.fields as typeof type.fields;
  }

  await type.save();
  res.json({ success: true, data: { assetType: type } });
});

export const deleteAssetType = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) throw new AppError(400, 'Invalid id', 'INVALID_ID');

  const type = await AssetType.findById(id);
  if (!type) throw new AppError(404, 'Asset type not found', 'NOT_FOUND');
  if (type.isSystem) {
    throw new AppError(400, 'System asset types cannot be deleted', 'SYSTEM_TYPE');
  }

  const inUse = await Asset.countDocuments({ typeId: type._id });
  if (inUse > 0) {
    throw new AppError(409, 'Asset type is in use by existing assets', 'TYPE_IN_USE');
  }

  await type.deleteOne();
  res.json({ success: true, data: { ok: true } });
});
