import { Schema, model, type InferSchemaType, type Types } from 'mongoose';

export const FIELD_TYPES = [
  'text',
  'number',
  'date',
  'money',
  'weight',
  'area',
  'boolean',
  'select',
] as const;

export type FieldType = (typeof FIELD_TYPES)[number];

const fieldDefinitionSchema = new Schema(
  {
    key: {
      type: String,
      required: true,
      trim: true,
      match: [/^[a-z][a-z0-9_]*$/, 'Field key must be snake_case starting with a letter'],
    },
    label: { type: String, required: true, trim: true },
    type: { type: String, required: true, enum: FIELD_TYPES },
    required: { type: Boolean, default: false },
    options: { type: [String], default: undefined },
    encrypted: { type: Boolean, default: false },
    unitHint: { type: String, trim: true },
  },
  { _id: false },
);

const assetTypeSchema = new Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^[a-z][a-z0-9_]*$/, 'Type key must be snake_case'],
    },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    icon: { type: String, trim: true },
    isSystem: { type: Boolean, default: false },
    fields: { type: [fieldDefinitionSchema], default: [] },
  },
  { timestamps: true },
);

export type FieldDefinition = InferSchemaType<typeof fieldDefinitionSchema>;
export type AssetTypeDoc = InferSchemaType<typeof assetTypeSchema> & { _id: Types.ObjectId };

export const AssetType = model('AssetType', assetTypeSchema);
