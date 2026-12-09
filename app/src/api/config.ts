import Constants from 'expo-constants';
import { Platform } from 'react-native';

function defaultApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');

  const fromExtra = Constants.expoConfig?.extra?.apiUrl as string | undefined;
  if (fromExtra) return fromExtra.replace(/\/$/, '');

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:4100/api/v1';
  }
  return 'http://127.0.0.1:4100/api/v1';
}

export const API_URL = defaultApiUrl();
