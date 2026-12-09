import { apiRequest } from './client';
import type { PlanCategory, PlanStatus, PlanSummary, VaultPlan } from '@/types/api';

export async function listPlans(params: {
  category?: PlanCategory | 'all';
  status?: PlanStatus | 'all';
  q?: string;
} = {}): Promise<{
  plans: VaultPlan[];
  summary: PlanSummary;
  categoryCounts: Record<string, number>;
}> {
  const category =
    params.category && params.category !== 'all' ? params.category : undefined;
  const status = params.status && params.status !== 'all' ? params.status : undefined;
  return apiRequest('/plans', {
    query: { category, status, q: params.q },
  });
}

export async function getPlan(id: string): Promise<{ plan: VaultPlan }> {
  return apiRequest(`/plans/${id}`);
}

export async function createPlan(body: {
  title: string;
  category: PlanCategory;
  targetPaisa: number;
  savedPaisa?: number;
  targetDate?: string;
  destination?: string;
  status?: PlanStatus;
  notes?: string;
}): Promise<{ plan: VaultPlan }> {
  return apiRequest('/plans', { method: 'POST', body });
}

export async function updatePlan(
  id: string,
  body: Partial<{
    title: string;
    category: PlanCategory;
    targetPaisa: number;
    savedPaisa: number;
    targetDate: string | null;
    destination: string | null;
    status: PlanStatus;
    notes: string | null;
  }>,
): Promise<{ plan: VaultPlan }> {
  return apiRequest(`/plans/${id}`, { method: 'PATCH', body });
}

export async function contributePlan(
  id: string,
  body: { amountPaisa: number; note?: string; date?: string },
): Promise<{ plan: VaultPlan }> {
  return apiRequest(`/plans/${id}/contribute`, { method: 'POST', body });
}

export async function deletePlan(id: string): Promise<void> {
  await apiRequest(`/plans/${id}`, { method: 'DELETE' });
}
