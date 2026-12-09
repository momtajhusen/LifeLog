import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { registerPushToken } from '@/api/pushTokens';

let handlerConfigured = false;

/** Configure how notifications behave when received while the app is foregrounded. */
export function configureForegroundNotifications(): void {
  if (handlerConfigured) return;
  handlerConfigured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getDeviceId(): string {
  return [Device.brand, Device.modelName, Device.osVersion]
    .filter(Boolean)
    .join('-')
    .slice(0, 120);
}

/**
 * Request notification permission, obtain the push token (native FCM/APNs
 * or Expo push token when an EAS projectId UUID is configured), and register
 * it with the LifeLog backend.
 */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  configureForegroundNotifications();

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'LifeLog Alerts',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#604183',
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
        },
      });
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      return null;
    }

    if (!Device.isDevice) {
      return null;
    }

    const platform: 'android' | 'ios' =
      Platform.OS === 'ios' ? 'ios' : 'android';
    const deviceId = getDeviceId();

    let token: string | null = null;
    let tokenType: 'fcm' | 'expo' = 'fcm';

    // Prefer native FCM/APNs device token for direct FCM V1 delivery
    try {
      const deviceToken = await Notifications.getDevicePushTokenAsync();
      if (typeof deviceToken.data === 'string' && deviceToken.data.length >= 10) {
        token = deviceToken.data;
        tokenType = 'fcm';
      }
    } catch {
      // Fall back to Expo push token when running without native FCM
    }

    // Fallback to Expo Push Token if EAS projectId is a valid UUID
    if (!token) {
      const projectId =
        (Constants.expoConfig?.extra?.eas?.projectId as string | undefined) ??
        (Constants.easConfig?.projectId as string | undefined);
      if (projectId && UUID_RE.test(projectId)) {
        const expoToken = await Notifications.getExpoPushTokenAsync({ projectId });
        if (expoToken.data) {
          token = expoToken.data;
          tokenType = 'expo';
        }
      }
    }

    if (!token) return null;

    await registerPushToken({
      token,
      platform,
      tokenType,
      deviceId,
    });

    return token;
  } catch (err) {
    console.warn('[pushNotifications] Registration skipped:', err);
    return null;
  }
}

/** Subscribe to foreground received & tapped notification events. */
export function subscribePushNotificationListeners(handlers?: {
  onReceive?: (notification: Notifications.Notification) => void;
  onResponse?: (response: Notifications.NotificationResponse) => void;
}): () => void {
  const receiveSub = Notifications.addNotificationReceivedListener((n) => {
    handlers?.onReceive?.(n);
  });
  const responseSub = Notifications.addNotificationResponseReceivedListener((r) => {
    handlers?.onResponse?.(r);
  });
  return () => {
    receiveSub.remove();
    responseSub.remove();
  };
}
