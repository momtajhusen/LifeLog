import { z } from 'zod';
import type { FieldDefinition } from '../models/AssetType.js';
import { AppError } from '../utils/errors.js';
import { decryptOptional, encryptOptional } from './crypto.js';

function fieldSchema(field: FieldDefinition): z.ZodTypeAny {
  let schema: z.ZodTypeAny;

  switch (field.type) {
    case 'text':
    case 'select':
      schema = z.string().trim();
      if (field.type === 'select' && field.options?.length) {
        schema = z.enum(field.options as [string, ...string[]]);
      }
      break;
    case 'number':
    case 'money':
    case 'weight':
    case 'area':
      schema = z.number().finite();
      if (field.type === 'money' || field.type === 'weight' || field.type === 'area') {
        schema = z.number().finite().nonnegative();
      }
      break;
    case 'date':
      schema = z.union([
        z.string().datetime({ offset: true }),
        z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        z.date(),
      ]);
      break;
    case 'boolean':
      schema = z.boolean();
      break;
    default:
      schema = z.unknown();
  }

  return field.required ? schema : schema.optional().nullable();
}

/** UI unit prefs stored with the asset (not AssetType field keys). */
const META_CUSTOM_KEYS = new Set(['weight_unit', 'area_unit']);

const metaSchemas: Record<string, z.ZodTypeAny> = {
  weight_unit: z.enum(['g', 'tola', 'ana', 'lal', 'ratti', 'masha']),
  area_unit: z.enum(['sqm', 'ropani', 'aana', 'paisa', 'daam', 'bigha', 'kattha', 'dhur']),
};

export function validateCustomValues(
  fields: FieldDefinition[],
  values: Record<string, unknown> | undefined | null,
): Record<string, unknown> {
  const input = values ?? {};
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of fields) {
    shape[field.key] = fieldSchema(field);
  }

  const allowedKeys = new Set([...fields.map((f) => f.key), ...META_CUSTOM_KEYS]);
  for (const key of Object.keys(input)) {
    if (!allowedKeys.has(key)) {
      throw new AppError(400, `Unknown custom field: ${key}`, 'INVALID_CUSTOM_FIELD');
    }
  }

  const fieldInput: Record<string, unknown> = {};
  const metaInput: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (META_CUSTOM_KEYS.has(key)) metaInput[key] = value;
    else fieldInput[key] = value;
  }

  const parsed = z.object(shape).safeParse(fieldInput);
  if (!parsed.success) {
    const msg = parsed.error.issues
      .map((i) => `${i.path.join('.') || 'value'}: ${i.message}`)
      .join('; ');
    throw new AppError(400, `Invalid custom values: ${msg}`, 'INVALID_CUSTOM_VALUES');
  }

  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(parsed.data)) {
    if (value !== undefined && value !== null && value !== '') {
      cleaned[key] = value instanceof Date ? value.toISOString() : value;
    }
  }

  for (const [key, value] of Object.entries(metaInput)) {
    if (value === undefined || value === null || value === '') continue;
    const metaParsed = metaSchemas[key].safeParse(value);
    if (!metaParsed.success) {
      throw new AppError(400, `Invalid custom values: ${key}: invalid unit`, 'INVALID_CUSTOM_VALUES');
    }
    cleaned[key] = metaParsed.data;
  }

  return cleaned;
}

/** Encrypt fields marked encrypted:true on the AssetType. */
export function encryptCustomValues(
  fields: FieldDefinition[],
  values: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...values };
  for (const field of fields) {
    if (!field.encrypted) continue;
    const raw = out[field.key];
    if (typeof raw === 'string') {
      out[field.key] = encryptOptional(raw);
    }
  }
  return out;
}

/** Decrypt encrypted custom fields for API responses. */
export function decryptCustomValues(
  fields: FieldDefinition[],
  values: Record<string, unknown> | undefined | null,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...(values ?? {}) };
  for (const field of fields) {
    if (!field.encrypted) continue;
    const raw = out[field.key];
    if (typeof raw === 'string') {
      out[field.key] = decryptOptional(raw);
    }
  }
  return out;
}
