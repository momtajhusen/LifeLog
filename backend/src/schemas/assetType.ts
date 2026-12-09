import { z } from 'zod';
import { FIELD_TYPES } from '../models/AssetType.js';

const fieldKey = z
  .string()
  .trim()
  .regex(/^[a-z][a-z0-9_]*$/, 'Must be snake_case starting with a letter');

export const fieldDefinitionSchema = z
  .object({
    key: fieldKey,
    label: z.string().trim().min(1).max(120),
    type: z.enum(FIELD_TYPES),
    required: z.boolean().optional().default(false),
    options: z.array(z.string().trim().min(1)).optional(),
    encrypted: z.boolean().optional().default(false),
    unitHint: z.string().trim().max(40).optional(),
  })
  .superRefine((field, ctx) => {
    if (field.type === 'select' && (!field.options || field.options.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'select fields require options',
        path: ['options'],
      });
    }
  });

export const createAssetTypeSchema = z.object({
  key: fieldKey,
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional(),
  icon: z.string().trim().max(40).optional(),
  fields: z.array(fieldDefinitionSchema).default([]),
});

export const updateAssetTypeSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(500).optional(),
  icon: z.string().trim().max(40).optional(),
  fields: z.array(fieldDefinitionSchema).optional(),
});
