import { apiRequest } from './client';

export interface RegisterPushTokenInput {
  token: string;
  platform: 'android' | 'ios' | 'web';
  tokenType?: 'fcm' | 'expo';
  deviceId?: string;
}

export async function registerPushToken(input: RegisterPushTokenInput) {
  return apiRequest<{
    pushToken: {
      id: string;
      token: string;
      platform: 'android' | 'ios' | 'web';
      tokenType: 'fcm' | 'expo';
      deviceId: string;
    };
  }>('/push-tokens', {
    method: 'POST',
    body: input,
  });
}

export async function deletePushToken(token: string) {
  return apiRequest<{ deleted: boolean }>('/push-tokens', {
    method: 'DELETE',
    body: { token },
  });
}

export async function sendTestPush(input?: { title?: string; body?: string }) {
  return apiRequest<{
    sent: number;
    total: number;
    results: Array<{
      token: string;
      tokenType: 'fcm' | 'expo';
      ok: boolean;
      messageId?: string;
      error?: string;
    }>;
  }>('/push-tokens/test', {
    method: 'POST',
    body: input ?? {},
  });
}
