import fs from 'node:fs';
import path from 'node:path';
import {
  cert,
  getApps,
  initializeApp,
  type ServiceAccount,
} from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import { PushToken } from '../models/PushToken.js';

let firebaseInitialized = false;
let firebaseInitAttempted = false;

function resolveServiceAccountPath(): string {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
    return path.resolve(process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
  }
  return path.resolve(process.cwd(), 'config/firebase-service-account.json');
}

function ensureFirebaseApp(): boolean {
  if (firebaseInitialized || getApps().length > 0) {
    firebaseInitialized = true;
    return true;
  }
  if (firebaseInitAttempted) return false;
  firebaseInitAttempted = true;

  const saPath = resolveServiceAccountPath();
  if (!fs.existsSync(saPath)) {
    console.warn(`[pushService] Firebase service account not found at ${saPath}`);
    return false;
  }

  try {
    const raw = fs.readFileSync(saPath, 'utf8');
    const serviceAccount = JSON.parse(raw) as ServiceAccount;
    initializeApp({
      credential: cert(serviceAccount),
    });
    firebaseInitialized = true;
    return true;
  } catch (err) {
    console.error('[pushService] Failed to initialize firebase-admin:', err);
    return false;
  }
}

export interface PushPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
}

export interface PushSendResult {
  token: string;
  tokenType: 'fcm' | 'expo';
  ok: boolean;
  messageId?: string;
  error?: string;
}

async function sendViaExpoPush(
  token: string,
  payload: PushPayload,
): Promise<PushSendResult> {
  try {
    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: token,
        sound: 'default',
        title: payload.title,
        body: payload.body,
        data: payload.data ?? {},
      }),
    });
    const json = (await res.json()) as {
      data?: { id?: string; status?: string; message?: string };
    };
    if (!res.ok || json.data?.status === 'error') {
      return {
        token,
        tokenType: 'expo',
        ok: false,
        error: json.data?.message ?? `HTTP ${res.status}`,
      };
    }
    return {
      token,
      tokenType: 'expo',
      ok: true,
      messageId: json.data?.id,
    };
  } catch (err) {
    return {
      token,
      tokenType: 'expo',
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function sendPushToToken(
  token: string,
  payload: PushPayload,
): Promise<PushSendResult> {
  if (token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken[')) {
    return sendViaExpoPush(token, payload);
  }

  if (!ensureFirebaseApp()) {
    return {
      token,
      tokenType: 'fcm',
      ok: false,
      error: 'Firebase Admin SDK not initialized (missing service account JSON)',
    };
  }

  try {
    const messageId = await getMessaging().send({
      token,
      notification: {
        title: payload.title,
        body: payload.body,
      },
      data: payload.data,
      android: {
        priority: 'high',
        notification: {
          channelId: 'default',
          sound: 'default',
        },
      },
    });
    return { token, tokenType: 'fcm', ok: true, messageId };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    return { token, tokenType: 'fcm', ok: false, error: errorMessage };
  }
}

export async function sendPushToUser(
  userId: string,
  payload: PushPayload,
): Promise<PushSendResult[]> {
  const docs = await PushToken.find({ userId }).lean();
  if (docs.length === 0) return [];

  const results = await Promise.all(
    docs.map((doc) => sendPushToToken(String(doc.token), payload)),
  );

  // Clean up invalid / unregistered FCM tokens automatically
  const staleTokens = results
    .filter(
      (r) =>
        !r.ok &&
        r.error &&
        (r.error.includes('registration-token-not-registered') ||
          r.error.includes('invalid-registration-token')),
    )
    .map((r) => r.token);
  if (staleTokens.length > 0) {
    await PushToken.deleteMany({ userId, token: { $in: staleTokens } });
  }

  return results;
}
