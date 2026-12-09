import { Types } from 'mongoose';
import {
  ActivityLog,
  type ActivityCategory,
} from '../models/ActivityLog.js';

export type RecordActivityInput = {
  userId: string;
  category: ActivityCategory;
  action: string;
  title: string;
  message: string;
  entityType?: string;
  entityId?: string;
  meta?: Record<string, unknown>;
};

/** Fire-and-forget safe logger — never throws into request handlers */
export async function recordActivity(input: RecordActivityInput): Promise<void> {
  try {
    if (!Types.ObjectId.isValid(input.userId)) return;
    await ActivityLog.create({
      userId: input.userId,
      category: input.category,
      action: input.action,
      title: input.title,
      message: input.message,
      entityType: input.entityType,
      entityId: input.entityId,
      meta: input.meta,
      read: false,
    });
  } catch (err) {
    console.error('[activityLog]', err);
  }
}
