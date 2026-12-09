import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import { Plan, PLAN_CATEGORIES } from '../models/Plan.js';
import { checkPlanMilestones } from '../services/notificationService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';

function serialize(doc: Record<string, unknown>) {
  const contributions = Array.isArray(doc.contributions)
    ? doc.contributions.map((c: Record<string, unknown>) => ({
        _id: c._id ? String(c._id) : undefined,
        amountPaisa: Number(c.amountPaisa ?? 0),
        note: c.note ? String(c.note) : undefined,
        date: c.date instanceof Date ? c.date.toISOString() : c.date,
      }))
    : [];
  const targetPaisa = Number(doc.targetPaisa ?? 0);
  const savedPaisa = Number(doc.savedPaisa ?? 0);
  const progressPct =
    targetPaisa > 0 ? Math.min(100, Math.round((savedPaisa / targetPaisa) * 100)) : 0;

  return {
    ...doc,
    id: String(doc._id),
    _id: String(doc._id),
    targetPaisa,
    savedPaisa,
    progressPct,
    contributions,
  };
}

export const listPlans = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const query = req.query as unknown as {
    category?: string;
    status?: string;
    q?: string;
  };

  const filter: Record<string, unknown> = { userId };
  if (query.category) filter.category = query.category;
  if (query.status) filter.status = query.status;
  if (query.q) {
    filter.title = { $regex: query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  }

  const [items, allUserPlans] = await Promise.all([
    Plan.find(filter).sort({ status: 1, updatedAt: -1 }).lean(),
    Plan.find({ userId }).lean(),
  ]);

  let totalTargetPaisa = 0;
  let totalSavedPaisa = 0;
  let activeCount = 0;
  let completedCount = 0;
  const categoryCounts: Record<string, number> = {};
  for (const c of PLAN_CATEGORIES) categoryCounts[c] = 0;

  for (const p of allUserPlans) {
    categoryCounts[p.category] = (categoryCounts[p.category] ?? 0) + 1;
    if (p.status === 'completed') completedCount += 1;
    if (p.status === 'active') activeCount += 1;
    if (p.status !== 'paused') {
      totalTargetPaisa += Number(p.targetPaisa ?? 0);
      totalSavedPaisa += Number(p.savedPaisa ?? 0);
    }
  }

  const overallPct =
    totalTargetPaisa > 0
      ? Math.min(100, Math.round((totalSavedPaisa / totalTargetPaisa) * 100))
      : 0;

  res.json({
    success: true,
    data: {
      plans: items.map((d) => serialize(d as Record<string, unknown>)),
      summary: {
        totalTargetPaisa,
        totalSavedPaisa,
        overallPct,
        activeCount,
        completedCount,
        totalCount: allUserPlans.length,
      },
      categoryCounts,
    },
  });
});

export const getPlan = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) throw new AppError(400, 'Invalid id', 'INVALID_ID');

  const doc = await Plan.findOne({ _id: id, userId: req.user!.id }).lean();
  if (!doc) throw new AppError(404, 'Plan not found', 'NOT_FOUND');

  res.json({ success: true, data: { plan: serialize(doc as Record<string, unknown>) } });
});

export const createPlan = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as {
    title: string;
    category: string;
    targetPaisa: number;
    savedPaisa?: number;
    targetDate?: string;
    destination?: string;
    status?: 'active' | 'completed' | 'paused';
    notes?: string;
  };

  const savedPaisa = body.savedPaisa ?? 0;
  const status =
    body.status ?? (savedPaisa >= body.targetPaisa ? 'completed' : 'active');

  const contributions =
    savedPaisa > 0
      ? [{ amountPaisa: savedPaisa, note: 'Initial savings', date: new Date() }]
      : [];

  const created = await Plan.create({
    userId: req.user!.id,
    title: body.title,
    category: body.category,
    targetPaisa: body.targetPaisa,
    savedPaisa,
    targetDate: body.targetDate || undefined,
    destination: body.destination || undefined,
    status,
    notes: body.notes || undefined,
    contributions,
  });

  void checkPlanMilestones(created.toObject());

  res.status(201).json({
    success: true,
    data: { plan: serialize(created.toObject() as Record<string, unknown>) },
  });
});

export const updatePlan = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) throw new AppError(400, 'Invalid id', 'INVALID_ID');

  const existing = await Plan.findOne({ _id: id, userId: req.user!.id });
  if (!existing) throw new AppError(404, 'Plan not found', 'NOT_FOUND');

  const body = req.body as {
    title?: string;
    category?: string;
    targetPaisa?: number;
    savedPaisa?: number;
    targetDate?: string | null;
    destination?: string | null;
    status?: 'active' | 'completed' | 'paused';
    notes?: string | null;
  };

  if (body.title !== undefined) existing.title = body.title;
  if (body.category !== undefined) existing.category = body.category as typeof existing.category;
  if (body.targetPaisa !== undefined) existing.targetPaisa = body.targetPaisa;
  if (body.savedPaisa !== undefined) existing.savedPaisa = body.savedPaisa;
  if (body.targetDate !== undefined) existing.targetDate = body.targetDate ?? undefined;
  if (body.destination !== undefined) existing.destination = body.destination ?? undefined;
  if (body.notes !== undefined) existing.notes = body.notes ?? undefined;
  if (body.status !== undefined) {
    existing.status = body.status;
  } else if (existing.savedPaisa >= existing.targetPaisa && existing.status === 'active') {
    existing.status = 'completed';
  }

  await existing.save();
  void checkPlanMilestones(existing.toObject());

  res.json({
    success: true,
    data: { plan: serialize(existing.toObject() as Record<string, unknown>) },
  });
});

export const contributePlan = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) throw new AppError(400, 'Invalid id', 'INVALID_ID');

  const existing = await Plan.findOne({ _id: id, userId: req.user!.id });
  if (!existing) throw new AppError(404, 'Plan not found', 'NOT_FOUND');

  const body = req.body as {
    amountPaisa: number;
    note?: string;
    date?: string;
  };

  existing.contributions.unshift({
    amountPaisa: body.amountPaisa,
    note: body.note || undefined,
    date: body.date ? new Date(body.date) : new Date(),
  });
  existing.savedPaisa = Number(existing.savedPaisa ?? 0) + body.amountPaisa;
  if (existing.savedPaisa >= existing.targetPaisa && existing.status === 'active') {
    existing.status = 'completed';
  }

  await existing.save();
  void checkPlanMilestones(existing.toObject());

  res.json({
    success: true,
    data: { plan: serialize(existing.toObject() as Record<string, unknown>) },
  });
});

export const deletePlan = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) throw new AppError(400, 'Invalid id', 'INVALID_ID');

  const deleted = await Plan.findOneAndDelete({ _id: id, userId: req.user!.id });
  if (!deleted) throw new AppError(404, 'Plan not found', 'NOT_FOUND');

  res.json({ success: true, data: { deleted: true } });
});
