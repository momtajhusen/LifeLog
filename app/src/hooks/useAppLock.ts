import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import * as ScreenCapture from 'expo-screen-capture';
import { useLockStore } from '@/stores/lockStore';

export function useAppLock() {
  const pinEnabled = useLockStore((s) => s.pinEnabled);
  const autoLockMs = useLockStore((s) => s.autoLockMs);
  const suppressAutoLock = useLockStore((s) => s.suppressAutoLock);
  const lock = useLockStore((s) => s.lock);
  const backgroundAt = useRef<number | null>(null);

  useEffect(() => {
    void ScreenCapture.preventScreenCaptureAsync().catch(() => {
      // Web / unsupported platforms ignore
    });
    return () => {
      void ScreenCapture.allowScreenCaptureAsync().catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    const onChange = (next: AppStateStatus) => {
      if (!pinEnabled) return;

      // Camera / gallery / system pickers put the app in inactive or background.
      // While media pick is open we must not start (or apply) the auto-lock timer.
      if (useLockStore.getState().suppressAutoLock) {
        backgroundAt.current = null;
        return;
      }

      // iOS fires `inactive` for many UI sheets; only true background should arm the timer.
      if (next === 'background') {
        backgroundAt.current = Date.now();
        return;
      }

      if (next === 'active' && backgroundAt.current != null) {
        const elapsed = Date.now() - backgroundAt.current;
        backgroundAt.current = null;
        if (elapsed >= autoLockMs) lock();
      }
    };
    const sub = AppState.addEventListener('change', onChange);
    return () => sub.remove();
  }, [pinEnabled, autoLockMs, suppressAutoLock, lock]);
}
