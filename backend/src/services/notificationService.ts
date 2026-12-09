import { NotificationLog } from '../models/NotificationLog.js';
import { Plan } from '../models/Plan.js';
import { sendPushToUser } from './pushService.js';

export type AutoNotificationType =
  | 'plan_milestone_25'
  | 'plan_milestone_50'
  | 'plan_milestone_75'
  | 'plan_milestone_100'
  | 'plan_deadline_7d'
  | 'plan_deadline_3d'
  | 'plan_deadline_0d'
  | 'plan_low_savings'
  | 'asset_added'
  | 'document_added';

const MILESTONES: Array<{ pct: number; type: AutoNotificationType }> = [
  { pct: 25, type: 'plan_milestone_25' },
  { pct: 50, type: 'plan_milestone_50' },
  { pct: 75, type: 'plan_milestone_75' },
  { pct: 100, type: 'plan_milestone_100' },
];

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function formatNpr(paisa?: number | null): string {
  if (!paisa || paisa <= 0) return 'Rs. 0';
  const rupees = Math.round(paisa / 100);
  return `Rs. ${rupees.toLocaleString('en-IN')}`;
}

/**
 * Send a push notification only if (userId, type, referenceId) has not been
 * recorded in NotificationLog yet. Uses the unique compound index to prevent
 * duplicate sends even under concurrent triggers.
 */
async function sendOnce(params: {
  userId: string;
  type: AutoNotificationType;
  referenceId: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}): Promise<boolean> {
  try {
    const exists = await NotificationLog.exists({
      userId: params.userId,
      type: params.type,
      referenceId: params.referenceId,
    });
    if (exists) return false;

    await NotificationLog.create({
      userId: params.userId,
      type: params.type,
      referenceId: params.referenceId,
      sentAt: new Date(),
    });
  } catch (err) {
    // E11000 duplicate key -> another worker/request already logged it
    const code = (err as { code?: number })?.code;
    if (code === 11000) return false;
    console.error('[notificationService] Failed to record NotificationLog:', err);
    return false;
  }

  try {
    await sendPushToUser(params.userId, {
      title: params.title,
      body: params.body,
      data: {
        type: params.type,
        referenceId: params.referenceId,
        ...(params.data ?? {}),
      },
    });
    return true;
  } catch (err) {
    console.error('[notificationService] Failed to send push:', err);
    return false;
  }
}

export interface PlanSnapshot {
  _id: unknown;
  userId: unknown;
  title: string;
  targetPaisa: number;
  savedPaisa: number;
  targetDate?: string | null;
  status?: string;
  createdAt?: Date | string;
}

/** Check and trigger 25%, 50%, 75%, and 100% savings milestone notifications. */
export async function checkPlanMilestones(plan: PlanSnapshot): Promise<void> {
  const target = Number(plan.targetPaisa ?? 0);
  const saved = Number(plan.savedPaisa ?? 0);
  if (target <= 0 || saved <= 0) return;

  const pct = (saved / target) * 100;
  const userId = String(plan.userId);
  const planId = String(plan._id);

  // Send only the highest newly reached milestone(s) not yet logged
  for (const m of MILESTONES) {
    if (pct >= m.pct) {
      const title =
        m.pct === 100
          ? `Goal achieved: ${plan.title}!`
          : `${m.pct}% saved for ${plan.title}`;
      const body =
        m.pct === 100
          ? `You reached your ${formatNpr(target)} target.`
          : `You have saved ${formatNpr(saved)} of ${formatNpr(target)}.`;
      await sendOnce({
        userId,
        type: m.type,
        referenceId: planId,
        title,
        body,
        data: { entityType: 'plan', planId },
      });
    }
  }
}

/** Trigger confirmation push when a user adds a new asset. */
export async function notifyAssetAdded(params: {
  userId: string;
  assetId: string;
  name: string;
  valuePaisa?: number | null;
}): Promise<void> {
  const valueText =
    params.valuePaisa && params.valuePaisa > 0
      ? ` (${formatNpr(params.valuePaisa)})`
      : '';
  await sendOnce({
    userId: params.userId,
    type: 'asset_added',
    referenceId: params.assetId,
    title: 'New asset added',
    body: `“${params.name}”${valueText} was saved to your vault.`,
    data: { entityType: 'asset', assetId: params.assetId },
  });
}

/** Trigger confirmation push when a user uploads a new document. */
export async function notifyDocumentAdded(params: {
  userId: string;
  documentId: string;
  title: string;
  category?: string;
  fileCount?: number;
}): Promise<void> {
  const filesNote =
    params.fileCount && params.fileCount > 1
      ? ` (${params.fileCount} files)`
      : '';
  await sendOnce({
    userId: params.userId,
    type: 'document_added',
    referenceId: params.documentId,
    title: 'Document saved',
    body: `“${params.title}”${filesNote} is safely stored in your vault.`,
    data: { entityType: 'document', documentId: params.documentId },
  });
}

function daysUntilDate(targetDateStr: string, now: Date): number | null {
  const parsed = new Date(`${targetDateStr.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  const targetUtc = Date.UTC(
    parsed.getUTCFullYear(),
    parsed.getUTCMonth(),
    parsed.getUTCDate(),
  );
  return Math.round((targetUtc - todayUtc) / ONE_DAY_MS);
}

/**
 * Daily sweep across active plans to check:
 * 1) Savings milestones (25 / 50 / 75 / 100%)
 * 2) Deadline reminders (7 days, 3 days, and day-of targetDate)
 * 3) Low savings alert (active 30+ days with < 10% saved)
 */
export async function runDailyPlanNotificationSweep(): Promise<{
  checked: number;
  triggered: number;
}> {
  const now = new Date();
  const plans = await Plan.find({ status: 'active' }).lean<PlanSnapshot[]>();
  let triggered = 0;

  for (const plan of plans) {
    const userId = String(plan.userId);
    const planId = String(plan._id);
    const target = Number(plan.targetPaisa ?? 0);
    const saved = Number(plan.savedPaisa ?? 0);

    // 1. Milestones
    await checkPlanMilestones(plan);

    // 2. Deadline reminders (7d, 3d, 0d)
    if (plan.targetDate) {
      const daysLeft = daysUntilDate(plan.targetDate, now);
      if (daysLeft === 7) {
        if (
          await sendOnce({
            userId,
            type: 'plan_deadline_7d',
            referenceId: planId,
            title: `7 days left: ${plan.title}`,
            body: `Target date is in 7 days. Saved ${formatNpr(saved)} of ${formatNpr(target)}.`,
            data: { entityType: 'plan', planId },
          })
        ) {
          triggered += 1;
        }
      } else if (daysLeft === 3) {
        if (
          await sendOnce({
            userId,
            type: 'plan_deadline_3d',
            referenceId: planId,
            title: `3 days left: ${plan.title}`,
            body: `Your target date is 3 days away. Saved ${formatNpr(saved)} of ${formatNpr(target)}.`,
            data: { entityType: 'plan', planId },
          })
        ) {
          triggered += 1;
        }
      } else if (daysLeft === 0) {
        if (
          await sendOnce({
            userId,
            type: 'plan_deadline_0d',
            referenceId: planId,
            title: `Target date today: ${plan.title}`,
            body: `Today is the target date for “${plan.title}” (${formatNpr(saved)} / ${formatNpr(target)}).`,
            data: { entityType: 'plan', planId },
          })
        ) {
          triggered += 1;
        }
      }
    }

    // 3. Low savings alert (active 30+ days and < 10% saved)
    if (plan.createdAt && target > 0) {
      const ageDays = (now.getTime() - new Date(plan.createdAt).getTime()) / ONE_DAY_MS;
      const progress = saved / target;
      if (ageDays >= 30 && progress < 0.1) {
        if (
          await sendOnce({
            userId,
            type: 'plan_low_savings',
            referenceId: planId,
            title: `Keep going on ${plan.title}`,
            body: `It’s been over 30 days and you’re under 10% (${formatNpr(saved)} / ${formatNpr(target)}). Even a small contribution helps!`,
            data: { entityType: 'plan', planId },
          })
        ) {
          triggered += 1;
        }
      }
    }
  }

  return { checked: plans.length, triggered };
}

let schedulerTimer: NodeJS.Timeout | null = null;
let initialTimer: NodeJS.Timeout | null = null;

/** Start the daily background scheduler for plan notifications. */
export function startNotificationScheduler(): void {
  if (process.env.NODE_ENV === 'test' || schedulerTimer) return;

  // Run an initial sweep 30s after startup, then every 24 hours.
  initialTimer = setTimeout(() => {
    void runDailyPlanNotificationSweep().catch((err) => {
      console.error('[notificationService] Initial sweep failed:', err);
    });
  }, 30_000);
  initialTimer.unref();

  schedulerTimer = setInterval(() => {
    void runDailyPlanNotificationSweep().catch((err) => {
      console.error('[notificationService] Daily sweep failed:', err);
    });
  }, ONE_DAY_MS);
  schedulerTimer.unref();
}
