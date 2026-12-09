import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as ScreenCapture from 'expo-screen-capture';
import { Alert, Platform } from 'react-native';
import { useLockStore } from '@/stores/lockStore';
import type { AssetAttachment } from '@/utils/assetMedia';
import { requestImageCrop } from '@/utils/imageCropBridge';

export type PhotoSource = 'camera' | 'gallery';

/**
 * Camera/gallery send the app to background. Suppress vault auto-lock and
 * temporarily allow screen capture so the system camera is not blocked /
 * force-killed (which remounts the app onto login).
 */
async function withAutoLockSuppressed<T>(fn: () => Promise<T>): Promise<T> {
  const { setSuppressAutoLock } = useLockStore.getState();
  setSuppressAutoLock(true);
  await ScreenCapture.allowScreenCaptureAsync().catch(() => undefined);
  try {
    return await fn();
  } finally {
    // AppState often fires `active` a tick after the picker closes.
    setTimeout(() => {
      useLockStore.getState().setSuppressAutoLock(false);
      void ScreenCapture.preventScreenCaptureAsync().catch(() => undefined);
    }, 800);
  }
}

export async function captureFromCamera(): Promise<AssetAttachment | null> {
  return withAutoLockSuppressed(async () => {
    try {
      const current = await ImagePicker.getCameraPermissionsAsync();
      const perm = current.granted
        ? current
        : await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Camera permission',
          'Settings mein LifeLog ke liye Camera allow karein.',
        );
        return null;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.85,
        exif: false,
      });
      if (result.canceled || !result.assets?.[0]) return null;
      const shot = result.assets[0];
      const cropped = await requestImageCrop({
        uri: shot.uri,
        width: shot.width,
        height: shot.height,
      });
      if (!cropped) return null;
      return attachmentFromAsset({
        ...shot,
        uri: cropped.uri,
        width: cropped.width ?? shot.width,
        height: cropped.height ?? shot.height,
        fileName: shot.fileName ?? `photo-${Date.now()}.jpg`,
        mimeType: 'image/jpeg',
        fileSize: shot.fileSize,
      });
    } catch (err) {
      Alert.alert(
        'Camera failed',
        err instanceof Error ? err.message : 'Try Gallery instead.',
      );
      return null;
    }
  });
}

export async function pickFromGallery(): Promise<AssetAttachment | null> {
  return withAutoLockSuppressed(async () => {
    try {
      const current = await ImagePicker.getMediaLibraryPermissionsAsync();
      const perm = current.granted
        ? current
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Photos permission',
          'Settings mein LifeLog ke liye Photos allow karein.',
        );
        return null;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.85,
        exif: false,
      });
      if (result.canceled || !result.assets?.[0]) return null;
      return attachmentFromAsset(result.assets[0]);
    } catch (err) {
      Alert.alert(
        'Gallery failed',
        err instanceof Error ? err.message : 'Try again.',
      );
      return null;
    }
  });
}

function attachmentFromAsset(a: ImagePicker.ImagePickerAsset): AssetAttachment {
  const ext =
    a.mimeType?.includes('png')
      ? 'png'
      : a.mimeType?.includes('webp')
        ? 'webp'
        : 'jpg';
  return {
    name: a.fileName ?? `photo-${Date.now()}.${ext}`,
    mimeType: a.mimeType ?? 'image/jpeg',
    size: a.fileSize,
    uri: a.uri,
  };
}

/** PDF or image file from the system document picker. */
export async function pickPdfOrFile(): Promise<AssetAttachment | null> {
  return withAutoLockSuppressed(async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || !result.assets?.[0]) return null;
      const a = result.assets[0];
      return {
        name: a.name,
        mimeType: a.mimeType ?? undefined,
        size: a.size,
        uri: a.uri,
      };
    } catch {
      Alert.alert(
        'Could not open files',
        Platform.OS === 'ios' ? 'Try again or pick a photo.' : 'Try again.',
      );
      return null;
    }
  });
}
