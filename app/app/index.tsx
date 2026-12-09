import { Redirect } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';
import { useLockStore } from '@/stores/lockStore';

export default function Index() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hydrated = useAuthStore((s) => s.hydrated);
  const pinEnabled = useLockStore((s) => s.pinEnabled);
  const isLocked = useLockStore((s) => s.isLocked);
  const pinSet = useLockStore((s) => s.pinSet);

  if (!hydrated) return null;

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  if (pinEnabled && pinSet && isLocked) {
    return <Redirect href="/(lock)/unlock" />;
  }

  if (isAuthenticated && !pinSet) {
    return <Redirect href="/(auth)/setup-lock" />;
  }

  return <Redirect href="/(app)/(tabs)" />;
}
