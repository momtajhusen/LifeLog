import type { Request, Response } from 'express';
import { z } from 'zod';
import { PushToken, type PushTokenDoc } from '../models/PushToken.js';
import { sendPushToUser } from '../services/pushService.js';

export const registerPushTokenSchema = z.object({
  token: z.string().min(10).max(512),
  platform: z.enum(['android', 'ios', 'web']),
  tokenType: z.enum(['fcm', 'expo']).optional(),
  deviceId: z.string().max(128).optional(),
});

export const deletePushTokenSchema = z.object({
  token: z.string().min(10).max(512),
});

export const testPushSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  body: z.string().min(1).max(400).optional(),
});

export async function registerPushToken(req: Request, res: Response) {
  const userId = req.user!.id;
  const { token, platform, deviceId } = req.body as z.infer<
    typeof registerPushTokenSchema
  >;
  const tokenType =
    (req.body as z.infer<typeof registerPushTokenSchema>).tokenType ??
    (token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken[')
      ? 'expo'
      : 'fcm');

  const doc = await PushToken.findOneAndUpdate(
    { userId, token },
    {
      $set: {
        platform,
        tokenType,
        deviceId: deviceId ?? '',
      },
    },
    { upsert: true, new: true },
  ).lean<PushTokenDoc | null>();

  res.status(201).json({
    success: true,
    data: {
      pushToken: {
        id: String(doc?._id),
        token: doc?.token,
        platform: doc?.platform,
        tokenType: doc?.tokenType,
        deviceId: doc?.deviceId,
      },
    },
  });
}

export async function listPushTokens(req: Request, res: Response) {
  const userId = req.user!.id;
  const docs = await PushToken.find({ userId }).sort({ updatedAt: -1 }).lean();
  res.json({
    success: true,
    data: {
      pushTokens: docs.map((d) => ({
        id: String(d._id),
        token: d.token,
        platform: d.platform,
        tokenType: d.tokenType,
        deviceId: d.deviceId,
        updatedAt: d.updatedAt,
      })),
    },
  });
}

export async function deletePushToken(req: Request, res: Response) {
  const userId = req.user!.id;
  const { token } = req.body as z.infer<typeof deletePushTokenSchema>;
  await PushToken.deleteOne({ userId, token });
  res.json({ success: true, data: { deleted: true } });
}

export async function sendTestPush(req: Request, res: Response) {
  const userId = req.user!.id;
  const { title, body } = (req.body ?? {}) as z.infer<typeof testPushSchema>;
  const results = await sendPushToUser(userId, {
    title: title ?? 'LifeLog Vault',
    body: body ?? 'Push notifications are active on this device.',
    data: { type: 'test' },
  });
  res.json({
    success: true,
    data: {
      sent: results.filter((r) => r.ok).length,
      total: results.length,
      results,
    },
  });
}
