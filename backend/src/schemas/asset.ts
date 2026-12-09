import { z } from 'zod';
import { ACQUIRED_METHODS, ASSET_STATUSES } from '../models/Asset.js';

const ownerSchema = z.object({
  personId: z.string().optional(),
  name: z.string().trim().min(1).max(120),
  sharePercent: z.number().min(0).max(100),
});

export const createAssetSchema = z.object({
  name: z.string().trim().min(1).max(200),
  typeId: z.string().min(1),
  owners: z.array(ownerSchema).default([]),
  acquiredDate: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional(),
  acquiredMethod: z.enum(ACQUIRED_METHODS).optional(),
  costPaisa: z.number().int().nonnegative().optional(),
  currentValuePaisa: z.number().int().nonnegative().optional(),
  status: z.enum(ASSET_STATUSES).optional(),
  papersLocation: z.string().trim().max(500).optional(),
  nominee: z
    .object({
      personId: z.string().optional(),
      name: z.string().trim().min(1).max(120),
    })
    .optional(),
  tags: z.array(z.string().trim().min(1).max(40)).default([]),
  notes: z.string().trim().max(5000).optional(),
  attachments: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(260),
        mimeType: z.string().trim().max(120).optional(),
        size: z.number().int().nonnegative().optional(),
        uri: z.string().trim().max(2000).optional(),
      }),
    )
    .max(20)
    .optional(),
  customValues: z.record(z.unknown()).optional(),
});

export const updateAssetSchema = createAssetSchema.partial().omit({ typeId: true });

export const listAssetsQuerySchema = z.object({
  typeKey: z.string().optional(),
  typeId: z.string().optional(),
  status: z.enum(ASSET_STATUSES).optional(),
  tag: z.string().optional(),
  owner: z.string().optional(),
  q: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(50),
});
