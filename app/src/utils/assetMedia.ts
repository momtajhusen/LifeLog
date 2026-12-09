import type { Asset } from '@/types/api';

export type AssetAttachment = NonNullable<Asset['attachments']>[number];

export function isImageAttachment(a: AssetAttachment): boolean {
  if (a.mimeType?.startsWith('image/')) return true;
  const name = a.name?.toLowerCase() ?? '';
  return /\.(jpe?g|png|gif|webp|heic|heif)$/i.test(name);
}

export function isPdfAttachment(a: AssetAttachment): boolean {
  if (a.mimeType === 'application/pdf') return true;
  return /\.pdf$/i.test(a.name ?? '');
}

/** First image URI for list/detail thumbnails. */
export function firstImageUri(attachments?: AssetAttachment[] | null): string | undefined {
  if (!attachments?.length) return undefined;
  const hit = attachments.find((a) => isImageAttachment(a) && Boolean(a.uri));
  return hit?.uri;
}

export function hasPdfAttachment(attachments?: AssetAttachment[] | null): boolean {
  return Boolean(attachments?.some(isPdfAttachment));
}
