import type { VaultDocument, VaultDocumentFile } from '@/types/api';

export function documentFilesOf(doc: Pick<
  VaultDocument,
  'files' | 'fileName' | 'mimeType' | 'size' | 'uri'
>): VaultDocumentFile[] {
  if (doc.files?.length) return doc.files;
  if (doc.fileName) {
    return [
      {
        name: doc.fileName,
        mimeType: doc.mimeType,
        size: doc.size,
        uri: doc.uri,
      },
    ];
  }
  return [];
}

export function isImageFile(file: Pick<VaultDocumentFile, 'mimeType' | 'uri' | 'name'>) {
  if (file.mimeType?.startsWith('image/')) return true;
  const probe = `${file.uri ?? ''} ${file.name ?? ''}`;
  return /\.(jpe?g|png|gif|webp|heic|heif)$/i.test(probe);
}
