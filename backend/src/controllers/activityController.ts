import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import {
  ActivityLog,
  ACTIVITY_CATEGORIES,
  type ActivityCategory,
} from '../models/ActivityLog.js';
import { recordActivity } from '../services/activityLog.js';
import { AppError } from '../utils/errors.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function serialize(log: Record<string, unknown>) {
  return {
    ...log,
    id: String(log._id),
    _id: String(log._id),
  };
}

export const listActivity = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const category = req.query.category as string | undefined;
  const unreadOnly = String(req.query.unreadOnly ?? '') === 'true';
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 40));

  const filter: Record<string, unknown> = { userId };
  if (category && ACTIVITY_CATEGORIES.includes(category as ActivityCategory)) {
    filter.category = category;
  }
  if (unreadOnly) filter.read = false;

  const skip = (page - 1) * limit;
  const [items, total, unreadCount] = await Promise.all([
    ActivityLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ActivityLog.countDocuments(filter),
    ActivityLog.countDocuments({ userId, read: false }),
  ]);

  const byCategory = await ActivityLog.aggregate<{ _id: string; count: number }>([
    { $match: { userId: new Types.ObjectId(userId) } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);

  const categoryCounts: Record<string, number> = {};
  for (const c of ACTIVITY_CATEGORIES) categoryCounts[c] = 0;
  for (const row of byCategory) categoryCounts[row._id] = row.count;

  res.json({
    success: true,
    data: {
      notifications: items.map((i) => serialize(i as Record<string, unknown>)),
      unreadCount,
      categoryCounts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    },
  });
});

export const markRead = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) throw new AppError(400, 'Invalid id', 'INVALID_ID');

  const log = await ActivityLog.findOneAndUpdate(
    { _id: id, userId: req.user!.id },
    { $set: { read: true } },
    { new: true },
  ).lean();
  if (!log) throw new AppError(404, 'Notification not found', 'NOT_FOUND');

  res.json({ success: true, data: { notification: serialize(log as Record<string, unknown>) } });
});

export const markAllRead = asyncHandler(async (req: Request, res: Response) => {
  const category = req.body?.category as string | undefined;
  const filter: Record<string, unknown> = { userId: req.user!.id, read: false };
  if (category && ACTIVITY_CATEGORIES.includes(category as ActivityCategory)) {
    filter.category = category;
  }
  const result = await ActivityLog.updateMany(filter, { $set: { read: true } });
  res.json({ success: true, data: { modified: result.modifiedCount } });
});

/** Client-side ops (lock, theme, etc.) */
export const createActivity = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as {
    category: ActivityCategory;
    action: string;
    title: string;
    message: string;
    entityType?: string;
    entityId?: string;
    meta?: Record<string, unknown>;
  };

  if (!ACTIVITY_CATEGORIES.includes(body.category)) {
    throw new AppError(400, 'Invalid category', 'INVALID_CATEGORY');
  }
  if (!body.action?.trim() || !body.title?.trim() || !body.message?.trim()) {
    throw new AppError(400, 'action, title and message are required', 'VALIDATION');
  }

  await recordActivity({
    userId: req.user!.id,
    category: body.category,
    action: body.action.trim(),
    title: body.title.trim(),
    message: body.message.trim(),
    entityType: body.entityType,
    entityId: body.entityId,
    meta: body.meta,
  });

  res.status(201).json({ success: true, data: { ok: true } });
});
