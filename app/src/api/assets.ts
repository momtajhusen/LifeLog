import { apiRequest } from './client';
import type { Asset, AssetType } from '@/types/api';

export async function listAssetTypes(): Promise<{ assetTypes: AssetType[] }> {
  return apiRequest('/asset-types');
}

export async function listAssets(params: {
  typeKey?: string;
  status?: string;
  tag?: string;
  owner?: string;
  q?: string;
  page?: number;
  limit?: number;
} = {}): Promise<{
  assets: Asset[];
  pagination: { page: number; limit: number; total: number; pages: number };
}> {
  return apiRequest('/assets', { query: params });
}

export async function getAsset(id: string): Promise<{ asset: Asset }> {
  return apiRequest(`/assets/${id}`);
}

export async function createAsset(body: Record<string, unknown>): Promise<{ asset: Asset }> {
  return apiRequest('/assets', { method: 'POST', body });
}

export async function updateAsset(
  id: string,
  body: Record<string, unknown>,
): Promise<{ asset: Asset }> {
  return apiRequest(`/assets/${id}`, { method: 'PATCH', body });
}

export async function deleteAsset(id: string): Promise<void> {
  await apiRequest(`/assets/${id}`, { method: 'DELETE' });
}

export async function createAssetType(body: {
  key: string;
  name: string;
  description?: string;
  fields: Array<{
    key: string;
    label: string;
    type: string;
    required?: boolean;
    options?: string[];
    encrypted?: boolean;
  }>;
}): Promise<{ assetType: AssetType }> {
  return apiRequest('/asset-types', { method: 'POST', body });
}
