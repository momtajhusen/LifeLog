import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import { Document, DOCUMENT_CATEGORIES } from '../models/Document.js';
import { recordActivity } from '../services/activityLog.js';
import { notifyDocumentAdded } from '../services/notificationService.js';
import {
  normalizeDocumentFiles,
  primaryFileFields,
} from '../utils/documentFiles.js';
import { AppError } from '../utils/errors.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function serialize(doc: Record<string, unknown>) {
  const files = normalizeDocumentFiles({
    files: doc.files as { name: string; mimeType?: string; size?: number; uri?: string }[] | undefined,
    fileName: doc.fileName as string | undefined,
    mimeType: doc.mimeType as string | undefined,
    size: doc.size as number | undefined,
    uri: doc.uri as string | undefined,
  });
  const primary = primaryFileFields(files);
  return {
    ...doc,
    ...primary,
    files,
    fileCount: files.length,
    id: String(doc._id),
    _id: String(doc._id),
    assetId: doc.assetId ? String(doc.assetId) : undefined,
  };
}

export const listDocuments = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const query = req.query as unknown as {
    category?: string;
    q?: string;
    assetId?: string;
    page: number;
    limit: number;
  };

  const filter: Record<string, unknown> = { userId };
  if (query.category) filter.category = query.category;
  if (query.assetId) {
    if (!Types.ObjectId.isValid(query.assetId)) {
      throw new AppError(400, 'Invalid assetId', 'INVALID_ID');
    }
    filter.assetId = query.assetId;
  }
  if (query.q) filter.$text = { $search: query.q };

  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    Document.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(query.limit).lean(),
    Document.countDocuments(filter),
  ]);

  const byCategory = await Document.aggregate<{ _id: string; count: number }>([
    { $match: { userId: new Types.ObjectId(userId) } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const categoryCounts: Record<string, number> = {};
  for (const c of DOCUMENT_CATEGORIES) categoryCounts[c] = 0;
  for (const row of byCategory) categoryCounts[row._id] = row.count;

  res.json({
    success: true,
    data: {
      documents: items.map((d) => serialize(d as Record<string, unknown>)),
      categoryCounts,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        pages: Math.ceil(total / query.limit) || 1,
      },
    },
  });
});

export const getDocument = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) throw new AppError(400, 'Invalid id', 'INVALID_ID');

  const doc = await Document.findOne({ _id: id, userId: req.user!.id }).lean();
  if (!doc) throw new AppError(404, 'Document not found', 'NOT_FOUND');

  res.json({ success: true, data: { document: serialize(doc as Record<string, unknown>) } });
});

export const createDocument = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as {
    title: string;
    category: string;
    files?: { name: string; mimeType?: string; size?: number; uri?: string }[];
    fileName?: string;
    mimeType?: string;
    size?: number;
    uri?: string;
    assetId?: string;
    notes?: string;
    tags?: string[];
  };

  if (body.assetId && !Types.ObjectId.isValid(body.assetId)) {
    throw new AppError(400, 'Invalid assetId', 'INVALID_ID');
  }

  const files = normalizeDocumentFiles(body);
  if (!files.length) {
    throw new AppError(400, 'At least one file is required', 'VALIDATION_ERROR');
  }
  const primary = primaryFileFields(files);

  const created = await Document.create({
    userId: req.user!.id,
    title: body.title,
    category: body.category,
    files,
    ...primary,
    assetId: body.assetId || undefined,
    notes: body.notes,
    tags: body.tags ?? [],
  });

  void recordActivity({
    userId: req.user!.id,
    category: 'documents',
    action: 'document.created',
    title: 'Document added',
    message: `Added “${created.title}” (${files.length} file${files.length === 1 ? '' : 's'}).`,
    entityType: 'document',
    entityId: String(created._id),
    meta: { category: created.category, fileCount: files.length },
  });

  void notifyDocumentAdded({
    userId: req.user!.id,
    documentId: String(created._id),
    title: created.title,
    category: created.category,
    fileCount: files.length,
  });

  res.status(201).json({
    success: true,
    data: { document: serialize(created.toObject() as Record<string, unknown>) },
  });
});

export const updateDocument = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) throw new AppError(400, 'Invalid id', 'INVALID_ID');

  const doc = await Document.findOne({ _id: id, userId: req.user!.id });
  if (!doc) throw new AppError(404, 'Document not found', 'NOT_FOUND');

  const body = req.body as Record<string, unknown>;
  if (body.title !== undefined) doc.title = body.title as string;
  if (body.category !== undefined) doc.category = body.category as typeof doc.category;
  if (body.notes !== undefined) doc.notes = body.notes as string;
  if (body.tags !== undefined) doc.tags = body.tags as string[];

  if (body.files !== undefined || body.fileName !== undefined) {
    const files = normalizeDocumentFiles({
      files: body.files as { name: string; mimeType?: string; size?: number; uri?: string }[] | undefined,
      fileName: (body.fileName as string | undefined) ?? doc.fileName,
      mimeType: (body.mimeType as string | undefined) ?? doc.mimeType,
      size: (body.size as number | undefined) ?? doc.size,
      uri: (body.uri as string | undefined) ?? doc.uri,
    });
    if (!files.length) {
      throw new AppError(400, 'At least one file is required', 'VALIDATION_ERROR');
    }
    const primary = primaryFileFields(files);
    doc.files = files as typeof doc.files;
    doc.fileName = primary.fileName;
    doc.mimeType = primary.mimeType;
    doc.size = primary.size;
    doc.uri = primary.uri;
  } else {
    if (body.mimeType !== undefined) doc.mimeType = body.mimeType as string;
    if (body.size !== undefined) doc.size = body.size as number;
    if (body.uri !== undefined) doc.uri = body.uri as string;
  }

  if (body.assetId !== undefined) {
    const assetId = body.assetId as string | null;
    if (assetId && !Types.ObjectId.isValid(assetId)) {
      throw new AppError(400, 'Invalid assetId', 'INVALID_ID');
    }
    doc.assetId = assetId ? new Types.ObjectId(assetId) : undefined;
  }

  await doc.save();

  void recordActivity({
    userId: req.user!.id,
    category: 'documents',
    action: 'document.updated',
    title: 'Document updated',
    message: `Updated “${doc.title}”.`,
    entityType: 'document',
    entityId: String(doc._id),
    meta: { category: doc.category },
  });

  res.json({
    success: true,
    data: { document: serialize(doc.toObject() as Record<string, unknown>) },
  });
});

export const deleteDocument = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) throw new AppError(400, 'Invalid id', 'INVALID_ID');

  const doc = await Document.findOneAndDelete({ _id: id, userId: req.user!.id });
  if (!doc) throw new AppError(404, 'Document not found', 'NOT_FOUND');

  void recordActivity({
    userId: req.user!.id,
    category: 'documents',
    action: 'document.deleted',
    title: 'Document deleted',
    message: `Removed “${doc.title}” from the vault.`,
    entityType: 'document',
    entityId: String(doc._id),
    meta: { category: doc.category },
  });

  res.json({ success: true, data: { ok: true } });
});
