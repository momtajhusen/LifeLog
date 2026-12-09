import { Schema, model, type InferSchemaType, type Types } from 'mongoose';

export const PLAN_CATEGORIES = [
  'home',
  'education',
  'emergency',
  'land',
  'vehicle',
  'wedding',
  'trip',
  'other',
] as const;

export type PlanCategory = (typeof PLAN_CATEGORIES)[number];

export const PLAN_STATUSES = ['active', 'completed', 'paused'] as const;

export type PlanStatus = (typeof PLAN_STATUSES)[number];

const contributionSchema = new Schema(
  {
    amountPaisa: { type: Number, required: true, min: 1 },
    note: { type: String, trim: true },
    date: { type: Date, default: () => new Date() },
  },
  { _id: true },
);

const planSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: PLAN_CATEGORIES,
      default: 'other',
      index: true,
    },
    targetPaisa: { type: Number, required: true, min: 1 },
    savedPaisa: { type: Number, required: true, min: 0, default: 0 },
    targetDate: { type: String, trim: true },
    destination: { type: String, trim: true },
    status: {
      type: String,
      required: true,
      enum: PLAN_STATUSES,
      default: 'active',
      index: true,
    },
    notes: { type: String, trim: true },
    contributions: { type: [contributionSchema], default: [] },
  },
  { timestamps: true },
);

planSchema.index({ userId: 1, status: 1, updatedAt: -1 });
planSchema.index({ userId: 1, category: 1, updatedAt: -1 });

export type PlanDoc = InferSchemaType<typeof planSchema> & { _id: Types.ObjectId };

export const Plan = model('Plan', planSchema);
