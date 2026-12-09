import { z } from 'zod';
import { DOCUMENT_CATEGORIES } from '../models/Document.js';

const documentFileSchema = z.object({
  name: z.string().trim().min(1).max(260),
  mimeType: z.string().trim().max(120).optional(),
  size: z.number().int().min(0).optional(),
  uri: z.string().trim().max(2000).optional(),
});

export const createDocumentSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    category: z.enum(DOCUMENT_CATEGORIES).default('other'),
    /** Preferred: one or more files */
    files: z.array(documentFileSchema).min(1).max(30).optional(),
    /** Legacy single-file fields (still accepted) */
    fileName: z.string().trim().min(1).max(260).optional(),
    mimeType: z.string().trim().max(120).optional(),
    size: z.number().int().min(0).optional(),
    uri: z.string().trim().max(2000).optional(),
    assetId: z.string().trim().optional(),
    notes: z.string().trim().max(2000).optional(),
    tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  })
  .superRefine((val, ctx) => {
    const hasFiles = Boolean(val.files?.length);
    const hasLegacy = Boolean(val.fileName?.trim());
    if (!hasFiles && !hasLegacy) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'At least one file is required',
        path: ['files'],
      });
    }
  });

export const updateDocumentSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  category: z.enum(DOCUMENT_CATEGORIES).optional(),
  files: z.array(documentFileSchema).min(1).max(30).optional(),
  fileName: z.string().trim().min(1).max(260).optional(),
  mimeType: z.string().trim().max(120).optional(),
  size: z.number().int().min(0).optional(),
  uri: z.string().trim().max(2000).optional(),
  assetId: z.string().trim().optional().nullable(),
  notes: z.string().trim().max(2000).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
});

export const listDocumentsQuerySchema = z.object({
  category: z.enum(DOCUMENT_CATEGORIES).optional(),
  q: z.string().trim().optional(),
  assetId: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(40),
});
