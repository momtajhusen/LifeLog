import { apiRequest } from './client';
import type { DocumentCategory, VaultDocument, VaultDocumentFile } from '@/types/api';

export async function listDocuments(params: {
  category?: DocumentCategory | 'all';
  q?: string;
  assetId?: string;
  page?: number;
  limit?: number;
} = {}): Promise<{
  documents: VaultDocument[];
  categoryCounts: Record<string, number>;
  pagination: { page: number; limit: number; total: number; pages: number };
}> {
  const category =
    params.category && params.category !== 'all' ? params.category : undefined;
  return apiRequest('/documents', {
    query: {
      category,
      q: params.q,
      assetId: params.assetId,
      page: params.page,
      limit: params.limit,
    },
  });
}

export async function getDocument(id: string): Promise<{ document: VaultDocument }> {
  return apiRequest(`/documents/${id}`);
}

export async function createDocument(body: {
  title: string;
  category: DocumentCategory;
  files?: VaultDocumentFile[];
  fileName?: string;
  mimeType?: string;
  size?: number;
  uri?: string;
  assetId?: string;
  notes?: string;
  tags?: string[];
}): Promise<{ document: VaultDocument }> {
  return apiRequest('/documents', { method: 'POST', body });
}

export async function updateDocument(
  id: string,
  body: Partial<{
    title: string;
    category: DocumentCategory;
    files: VaultDocumentFile[];
    fileName: string;
    mimeType?: string;
    size?: number;
    uri?: string;
    assetId?: string;
    notes?: string;
    tags?: string[];
  }>,
): Promise<{ document: VaultDocument }> {
  return apiRequest(`/documents/${id}`, { method: 'PATCH', body });
}

export async function deleteDocument(id: string): Promise<void> {
  await apiRequest(`/documents/${id}`, { method: 'DELETE' });
}
