import { Redirect, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HeaderActions, HeaderTitle } from '@/components/HeaderChrome';
import { useAuthStore } from '@/stores/authStore';
import { useLockStore } from '@/stores/lockStore';
import { screenHeaderOptionsWithInset, useTheme } from '@/theme';

export default function AppGroupLayout() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const pinEnabled = useLockStore((s) => s.pinEnabled);
  const pinSet = useLockStore((s) => s.pinSet);
  const isLocked = useLockStore((s) => s.isLocked);

  if (!isAuthenticated) return <Redirect href="/(auth)/login" />;
  if (pinEnabled && pinSet && isLocked) return <Redirect href="/(lock)/unlock" />;

  return (
    <Stack
      screenOptions={{
        ...screenHeaderOptionsWithInset(insets.top, colors),
        animation: 'slide_from_right',
        animationDuration: 220,
        headerTitle: ({ children }) => <HeaderTitle>{String(children)}</HeaderTitle>,
        headerRight: () => <HeaderActions />,
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="settings"
        options={{
          title: 'Settings',
          headerRight: () => <HeaderActions hideSettings />,
        }}
      />
      <Stack.Screen
        name="notifications"
        options={{
          title: 'Notifications',
          headerRight: () => <HeaderActions hideNotifications />,
        }}
      />
      <Stack.Screen name="add" options={{ title: 'Quick add' }} />
      <Stack.Screen name="documents/new" options={{ title: 'Add document' }} />
      <Stack.Screen name="documents/[id]" options={{ title: 'Document' }} />
      <Stack.Screen name="documents/edit/[id]" options={{ title: 'Edit document' }} />
      <Stack.Screen name="asset/new" options={{ title: 'New asset' }} />
      <Stack.Screen name="asset/[id]" options={{ title: 'Asset' }} />
      <Stack.Screen name="asset/edit/[id]" options={{ title: 'Edit asset' }} />
      <Stack.Screen name="plans/new" options={{ title: 'New goal' }} />
      <Stack.Screen name="plans/[id]" options={{ title: 'Goal' }} />
      <Stack.Screen name="plans/edit/[id]" options={{ title: 'Edit goal' }} />
    </Stack>
  );
}
