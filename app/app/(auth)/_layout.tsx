import { Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HeaderTitle } from '@/components/HeaderChrome';
import { screenHeaderOptionsWithInset, useTheme } from '@/theme';

export default function AuthLayout() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <Stack
      screenOptions={{
        ...screenHeaderOptionsWithInset(insets.top, colors),
        animation: 'fade_from_bottom',
        animationDuration: 220,
        headerTitle: ({ children }) => <HeaderTitle>{String(children)}</HeaderTitle>,
      }}
    >
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="register" options={{ title: 'First setup' }} />
      <Stack.Screen
        name="setup-lock"
        options={{ headerShown: false, headerBackVisible: false }}
      />
    </Stack>
  );
}
