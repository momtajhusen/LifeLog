import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Alert } from 'react-native';
import { useLockStore } from '@/stores/lockStore';

function safeFileName(name?: string | null, mimeType?: string | null): string {
  const raw = (name || 'lifelog-file').trim() || 'lifelog-file';
  const cleaned = raw.replace(/[^\w.\- ()[\]]+/g, '_').slice(0, 80);
  if (/\.\w{2,5}$/.test(cleaned)) return cleaned;
  if (mimeType?.includes('pdf')) return `${cleaned}.pdf`;
  if (mimeType === 'image/png') return `${cleaned}.png`;
  if (mimeType === 'image/webp') return `${cleaned}.webp`;
  if (mimeType?.startsWith('image/')) return `${cleaned}.jpg`;
  return cleaned;
}

async function withShareSheetOpen<T>(fn: () => Promise<T>): Promise<T> {
  const { setSuppressAutoLock } = useLockStore.getState();
  setSuppressAutoLock(true);
  try {
    return await fn();
  } finally {
    setTimeout(() => {
      useLockStore.getState().setSuppressAutoLock(false);
    }, 800);
  }
}

async function prepareShareUri(
  uri: string,
  fileName: string,
): Promise<string> {
  if (/^https?:\/\//i.test(uri)) {
    const dir = new Directory(Paths.cache, 'lifelog-downloads');
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
    const dest = new File(dir, fileName);
    const downloaded = await File.downloadFileAsync(uri, dest, { idempotent: true });
    return downloaded.uri;
  }

  // Prefer a cache copy with a friendly filename for the share sheet.
  try {
    const source = new File(uri);
    if (source.exists) {
      const dir = new Directory(Paths.cache, 'lifelog-downloads');
      if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
      const dest = new File(dir, fileName);
      if (dest.exists) dest.delete();
      await source.copy(dest);
      return dest.uri;
    }
  } catch {
    // content:// and some sandbox URIs — share original
  }
  return uri;
}

/** Opens the system share / Save to Files sheet for image or PDF. */
export async function downloadVaultFile(opts: {
  uri?: string | null;
  name?: string | null;
  mimeType?: string | null;
}): Promise<boolean> {
  const { uri, name, mimeType } = opts;
  if (!uri) {
    Alert.alert('Download', 'No file available.');
    return false;
  }

  try {
    const available = await Sharing.isAvailableAsync();
    if (!available) {
      Alert.alert('Download', 'Sharing is not available on this device.');
      return false;
    }

    const fileName = safeFileName(name, mimeType);
    const shareUri = await prepareShareUri(uri, fileName);

    await withShareSheetOpen(() =>
      Sharing.shareAsync(shareUri, {
        mimeType: mimeType || undefined,
        dialogTitle: name || 'Save file',
        UTI: mimeType?.includes('pdf')
          ? 'com.adobe.pdf'
          : mimeType?.startsWith('image/')
            ? 'public.image'
            : undefined,
      }),
    );
    return true;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Could not download file.';
    Alert.alert('Download failed', message);
    return false;
  }
}
