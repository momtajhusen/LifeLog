import { apiRequest } from './client';
import type { ActivityCategory, ActivityNotification } from '@/types/api';

export async function listNotifications(params: {
  category?: ActivityCategory | 'all';
  unreadOnly?: boolean;
  page?: number;
  limit?: number;
} = {}): Promise<{
  notifications: ActivityNotification[];
  unreadCount: number;
  categoryCounts: Record<string, number>;
  pagination: { page: number; limit: number; total: number; pages: number };
}> {
  const category =
    params.category && params.category !== 'all' ? params.category : undefined;
  return apiRequest('/notifications', {
    query: {
      category,
      unreadOnly: params.unreadOnly ? 'true' : undefined,
      page: params.page,
      limit: params.limit,
    },
  });
}

export async function markNotificationRead(id: string): Promise<{ notification: ActivityNotification }> {
  return apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
}

export async function markAllNotificationsRead(category?: ActivityCategory): Promise<{ modified: number }> {
  return apiRequest('/notifications/read-all', {
    method: 'PATCH',
    body: category ? { category } : {},
  });
}

export async function logClientActivity(input: {
  category: ActivityCategory;
  action: string;
  title: string;
  message: string;
  entityType?: string;
  entityId?: string;
  meta?: Record<string, unknown>;
}): Promise<void> {
  try {
    await apiRequest('/notifications', { method: 'POST', body: input });
  } catch {
    // never block UI for logging
  }
}
