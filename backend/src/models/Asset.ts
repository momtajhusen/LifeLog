import { Schema, model, type InferSchemaType, type Types } from 'mongoose';

export const ASSET_STATUSES = ['active', 'sold', 'gifted', 'lost', 'archived'] as const;
export const ACQUIRED_METHODS = [
  'purchase',
  'inheritance',
  'gift',
  'transfer',
  'other',
] as const;

const ownerShareSchema = new Schema(
  {
    personId: { type: Schema.Types.ObjectId, ref: 'Person' },
    name: { type: String, required: true, trim: true },
    sharePercent: { type: Number, required: true, min: 0, max: 100 },
  },
  { _id: false },
);

const assetSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    typeId: { type: Schema.Types.ObjectId, ref: 'AssetType', required: true, index: true },
    typeKey: { type: String, required: true, index: true },
    owners: { type: [ownerShareSchema], default: [] },
    acquiredDate: { type: Date },
    acquiredMethod: { type: String, enum: ACQUIRED_METHODS },
    /** Cost in integer paisa */
    costPaisa: { type: Number, min: 0 },
    /** Current value in integer paisa */
    currentValuePaisa: { type: Number, min: 0 },
    status: { type: String, enum: ASSET_STATUSES, default: 'active', index: true },
    papersLocation: { type: String, trim: true },
    nominee: {
      personId: { type: Schema.Types.ObjectId, ref: 'Person' },
      name: { type: String, trim: true },
    },
    tags: { type: [String], default: [], index: true },
    notes: { type: String, trim: true },
    /** Local/device file references (metadata only — no binary storage yet). */
    attachments: {
      type: [
        {
          name: { type: String, required: true, trim: true },
          mimeType: { type: String, trim: true },
          size: { type: Number, min: 0 },
          uri: { type: String, trim: true },
        },
      ],
      default: [],
    },
    /**
     * Custom field values keyed by AssetType field key.
     * Sensitive keys (encrypted: true on type) are stored encrypted.
     */
    customValues: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

assetSchema.index({ name: 'text', notes: 'text', tags: 'text' });

export type AssetDoc = InferSchemaType<typeof assetSchema> & { _id: Types.ObjectId };

export const Asset = model('Asset', assetSchema);
