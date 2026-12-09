import { Schema, model, type InferSchemaType } from 'mongoose';

export const ACTIVITY_CATEGORIES = [
  'assets',
  'documents',
  'auth',
  'security',
  'system',
] as const;
export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number];

const activityLogSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    category: {
      type: String,
      required: true,
      enum: ACTIVITY_CATEGORIES,
      index: true,
    },
    action: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    entityType: { type: String, trim: true },
    entityId: { type: String, trim: true },
    meta: { type: Schema.Types.Mixed },
    read: { type: Boolean, default: false, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

activityLogSchema.index({ userId: 1, createdAt: -1 });
activityLogSchema.index({ userId: 1, category: 1, createdAt: -1 });

export type ActivityLogDoc = InferSchemaType<typeof activityLogSchema> & {
  _id: Schema.Types.ObjectId;
};

export const ActivityLog = model('ActivityLog', activityLogSchema);
