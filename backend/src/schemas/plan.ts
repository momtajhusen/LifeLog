import { z } from 'zod';
import { PLAN_CATEGORIES, PLAN_STATUSES } from '../models/Plan.js';

export const createPlanSchema = z.object({
  title: z.string().trim().min(1).max(160),
  category: z.enum(PLAN_CATEGORIES).default('other'),
  targetPaisa: z.number().int().min(1),
  savedPaisa: z.number().int().min(0).default(0),
  targetDate: z.string().trim().max(32).optional(),
  destination: z.string().trim().max(160).optional(),
  status: z.enum(PLAN_STATUSES).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const updatePlanSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  category: z.enum(PLAN_CATEGORIES).optional(),
  targetPaisa: z.number().int().min(1).optional(),
  savedPaisa: z.number().int().min(0).optional(),
  targetDate: z.string().trim().max(32).optional().nullable(),
  destination: z.string().trim().max(160).optional().nullable(),
  status: z.enum(PLAN_STATUSES).optional(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export const contributePlanSchema = z.object({
  amountPaisa: z.number().int().min(1),
  note: z.string().trim().max(240).optional(),
  date: z.string().trim().optional(),
});

export const listPlansQuerySchema = z.object({
  category: z.enum(PLAN_CATEGORIES).optional(),
  status: z.enum(PLAN_STATUSES).optional(),
  q: z.string().trim().optional(),
});
