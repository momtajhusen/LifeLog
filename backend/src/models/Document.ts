import { Schema, model, type InferSchemaType, type Types } from 'mongoose';

export const DOCUMENT_CATEGORIES = [
  'land',
  'identity',
  'vehicle',
  'insurance',
  'investment',
  'receipt',
  'other',
] as const;

export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

const documentFileSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    mimeType: { type: String, trim: true },
    size: { type: Number, min: 0 },
    /** Local/device URI (metadata only — no binary storage yet). */
    uri: { type: String, trim: true },
  },
  { _id: false },
);

const documentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: DOCUMENT_CATEGORIES,
      default: 'other',
      index: true,
    },
    /** Multiple images / PDFs under one vault entry */
    files: { type: [documentFileSchema], default: [] },
    /**
     * Legacy single-file fields — kept in sync with files[0] for older clients.
     */
    fileName: { type: String, trim: true },
    mimeType: { type: String, trim: true },
    size: { type: Number, min: 0 },
    uri: { type: String, trim: true },
    /** Optional link to an asset in the vault */
    assetId: { type: Schema.Types.ObjectId, ref: 'Asset', index: true },
    notes: { type: String, trim: true },
    tags: { type: [String], default: [] },
  },
  { timestamps: true },
);

documentSchema.index({ userId: 1, createdAt: -1 });
documentSchema.index({ userId: 1, category: 1, createdAt: -1 });
documentSchema.index({ title: 'text', fileName: 'text', notes: 'text', tags: 'text' });

export type DocumentDoc = InferSchemaType<typeof documentSchema> & { _id: Types.ObjectId };

export const Document = model('Document', documentSchema);
