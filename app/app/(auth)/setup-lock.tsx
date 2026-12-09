import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { AnimatedSection } from '@/components/Motion';
import { PinPad } from '@/components/PinPad';
import { BrandMark, Button, Screen } from '@/components/ui';
import { useLockStore } from '@/stores/lockStore';
import { fonts, space, useTheme } from '@/theme';

const PIN_LEN = 4;

type Step = 'create' | 'confirm';

export default function SetupLockScreen() {
  const { colors, typography } = useTheme();
  const setPin = useLockStore((s) => s.setPin);
  const unlock = useLockStore((s) => s.unlock);
  const [step, setStep] = useState<Step>('create');
  const [draft, setDraft] = useState('');
  const [pin, setPinValue] = useState('');
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const advancing = useRef(false);

  useEffect(() => {
    if (pin.length !== PIN_LEN || advancing.current || loading) return;
    void (async () => {
      if (advancing.current) return;
      if (step === 'create') {
        advancing.current = true;
        setDraft(pin);
        setPinValue('');
        setStep('confirm');
        advancing.current = false;
        return;
      }
      if (pin !== draft) {
        setError(true);
        setTimeout(() => {
          setPinValue('');
          setError(false);
        }, 420);
        return;
      }
      advancing.current = true;
      setLoading(true);
      try {
        await setPin(pin);
        void import('@/api/notifications').then(({ logClientActivity }) =>
          logClientActivity({
            category: 'security',
            action: 'security.pin_set',
            title: 'PIN created',
            message: 'App lock PIN was set on this device.',
          }),
        );
        unlock();
        router.replace('/(app)/(tabs)');
      } finally {
        setLoading(false);
        advancing.current = false;
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin, step]);

  const title = step === 'create' ? 'Create PIN' : 'Confirm PIN';
  const hint = error
    ? step === 'confirm'
      ? 'PINs don’t match'
      : 'Try again'
    : step === 'create'
      ? 'Choose 4 digits'
      : 'Enter again';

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
          {title}
        </Text>
        <Text style={[typography.bodyMuted, { marginTop: 6, textAlign: 'center' }]}>
          {hint}
        </Text>
      </AnimatedSection>

      <AnimatedSection index={1} style={{ flex: 1, justifyContent: 'center', paddingVertical: space.lg }}>
        <PinPad
          value={pin}
          onChange={(next) => {
            setError(false);
            setPinValue(next);
          }}
          maxLength={PIN_LEN}
          error={error}
          disabled={loading}
        />
      </AnimatedSection>

      {step === 'confirm' ? (
        <Button
          title="Start over"
          variant="ghost"
          onPress={() => {
            setStep('create');
            setDraft('');
            setPinValue('');
            setError(false);
          }}
        />
      ) : (
        <View style={{ height: 48 }} />
      )}
    </Screen>
  );
}
