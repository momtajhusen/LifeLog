import Constants from 'expo-constants';

const PROD_API_URL = 'http://148.230.67.252:4100/api/v1';

function defaultApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');

  const fromExtra = Constants.expoConfig?.extra?.apiUrl as string | undefined;
  if (fromExtra) return fromExtra.replace(/\/$/, '');

  return PROD_API_URL;
}

export const API_URL = defaultApiUrl();
