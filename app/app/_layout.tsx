import 'react-native-gesture-handler';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ImageCropHost } from '@/components/ImageCropModal';
import { SplashOverlay } from '@/components/SplashOverlay';
import { useAppLock } from '@/hooks/useAppLock';
import {
  configureForegroundNotifications,
  registerForPushNotificationsAsync,
  subscribePushNotificationListeners,
} from '@/services/pushNotifications';
import { useAuthStore } from '@/stores/authStore';
import { useLockStore } from '@/stores/lockStore';
import { ThemeProvider, useTheme } from '@/theme';

export { ErrorBoundary } from 'expo-router';

configureForegroundNotifications();

void SplashScreen.preventAutoHideAsync();
if (Constants.executionEnvironment !== 'storeClient') {
  SplashScreen.setOptions({ duration: 300, fade: true });
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

function ThemedRoot() {
  const { colors, isDark } = useTheme();
  const hydrateAuth = useAuthStore((s) => s.hydrate);
  const hydratePin = useLockStore((s) => s.hydratePinFlag);
  const hydrated = useAuthStore((s) => s.hydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLocked = useLockStore((s) => s.isLocked);
  const nativeHidden = useRef(false);
  useAppLock();

  useEffect(() => {
    void (async () => {
      await Promise.all([hydrateAuth(), hydratePin()]);
    })();
  }, [hydrateAuth, hydratePin]);

  useEffect(() => {
    if (!hydrated || !isAuthenticated || isLocked) return;
    void registerForPushNotificationsAsync();
    return subscribePushNotificationListeners();
  }, [hydrated, isAuthenticated, isLocked]);

  const hideNativeSplash = useCallback(() => {
    if (nativeHidden.current) return;
    nativeHidden.current = true;
    void SplashScreen.hideAsync();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <QueryClientProvider client={queryClient}>
        {hydrated ? (
          <>
            <StatusBar style={isDark ? 'light' : 'dark'} />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.bg },
                animation: 'fade',
              }}
            >
              <Stack.Screen name="index" />
              <Stack.Screen name="(auth)" />
              <Stack.Screen name="(lock)" />
              <Stack.Screen name="(app)" />
            </Stack>
            <ImageCropHost />
          </>
        ) : null}
        <SplashOverlay ready={hydrated} onLayoutReady={hideNativeSplash} />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    ...MaterialIcons.font,
  });

  if (!fontsLoaded && !fontError) return null;

  return (
    <ThemeProvider>
      <ThemedRoot />
    </ThemeProvider>
  );
}
