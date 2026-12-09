import { Stack } from 'expo-router';
import { useTheme } from '@/theme';

export default function LockLayout() {
  const { colors } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="unlock" />
    </Stack>
  );
}
