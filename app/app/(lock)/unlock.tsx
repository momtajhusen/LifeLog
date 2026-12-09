import * as LocalAuthentication from 'expo-local-authentication';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { AnimatedSection } from '@/components/Motion';
import { PinPad } from '@/components/PinPad';
import { BrandMark, Screen } from '@/components/ui';
import { useLockStore } from '@/stores/lockStore';
import { fonts, space, useTheme } from '@/theme';

export default function UnlockScreen() {
  const { colors, typography } = useTheme();
  const verifyPin = useLockStore((s) => s.verifyPin);
  const unlock = useLockStore((s) => s.unlock);
  const biometricEnabled = useLockStore((s) => s.biometricEnabled);
  const pinLength = useLockStore((s) => s.pinLength);
  const maxLength = Math.min(6, Math.max(4, pinLength || 4));
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const verifying = useRef(false);

  const finish = (method: 'pin' | 'biometric') => {
    void import('@/api/notifications').then(({ logClientActivity }) =>
      logClientActivity({
        category: 'security',
        action: method === 'biometric' ? 'security.unlock_biometric' : 'security.unlock_pin',
        title: 'Vault unlocked',
        message:
          method === 'biometric' ? 'Unlocked with biometrics.' : 'Unlocked with PIN.',
      }),
    );
    unlock();
    router.replace('/(app)/(tabs)');
  };

  const tryBiometric = async () => {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (!hasHardware || !enrolled) return;

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock LifeLog',
      cancelLabel: 'Use PIN',
      disableDeviceFallback: true,
    });
    if (result.success) finish('biometric');
  };

  useEffect(() => {
    if (biometricEnabled) void tryBiometric();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (pin.length !== maxLength || verifying.current || busy) return;
    void (async () => {
      if (verifying.current) return;
      verifying.current = true;
      setBusy(true);
      try {
        const ok = await verifyPin(pin);
        if (!ok) {
          setError(true);
          setTimeout(() => {
            setPin('');
            setError(false);
          }, 420);
          return;
        }
        finish('pin');
      } finally {
        setBusy(false);
        verifying.current = false;
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin, maxLength]);

  return (
    <Screen safeTop style={{ justifyContent: 'space-between' }}>
      <AnimatedSection index={0} style={{ alignItems: 'center', marginTop: space.xl }}>
        <BrandMark size="lg" />
        <Text
          style={{
            fontFamily: fonts.extrabold,
            fontSize: 24,
            letterSpacing: -0.4,
            color: colors.ink,
            marginTop: space.lg,
          }}
        >
          Welcome back
        </Text>
        <Text style={[typography.bodyMuted, { marginTop: 6, textAlign: 'center' }]}>
          {error ? 'Wrong PIN' : 'Enter PIN'}
        </Text>
      </AnimatedSection>

      <AnimatedSection index={1} style={{ flex: 1, justifyContent: 'center', paddingVertical: space.lg }}>
        <PinPad
          value={pin}
          onChange={(next) => {
            setError(false);
            setPin(next);
          }}
          maxLength={maxLength}
          error={error}
          disabled={busy}
          onBiometric={biometricEnabled ? () => void tryBiometric() : undefined}
        />
      </AnimatedSection>

      <Text
        style={[
          typography.caption,
          { textAlign: 'center', color: colors.subtle, marginBottom: space.sm },
        ]}
      >
        LifeLog
      </Text>
    </Screen>
  );
}
