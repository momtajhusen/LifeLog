import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { AnimatedPressable } from '@/components/Motion';
import { fonts, radius, space, useTheme, type ColorTokens } from '@/theme';

type Props = {
  value: string;
  onChange: (next: string) => void;
  maxLength?: number;
  /** Shake / error tint on dots */
  error?: boolean;
  disabled?: boolean;
  /** Optional trailing key (e.g. biometric) instead of empty cell */
  onBiometric?: () => void;
  biometricLabel?: string;
};

const KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['bio', '0', 'back'],
] as const;

export function PinDots({
  length,
  filled,
  error,
}: {
  length: number;
  filled: number;
  error?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 14, justifyContent: 'center' }}>
      {Array.from({ length }, (_, i) => {
        const on = i < filled;
        return (
          <View
            key={i}
            style={{
              width: 14,
              height: 14,
              borderRadius: 7,
              backgroundColor: error
                ? colors.danger
                : on
                  ? colors.primary
                  : colors.outlineVariant,
              borderWidth: on || error ? 0 : 1.5,
              borderColor: colors.borderStrong,
              transform: [{ scale: on ? 1.05 : 1 }],
            }}
          />
        );
      })}
    </View>
  );
}

export function PinPad({
  value,
  onChange,
  maxLength = 6,
  error,
  disabled,
  onBiometric,
  biometricLabel = 'Biometrics',
}: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const press = (key: string) => {
    if (disabled) return;
    if (key === 'back') {
      onChange(value.slice(0, -1));
      return;
    }
    if (key === 'bio') {
      onBiometric?.();
      return;
    }
    if (value.length >= maxLength) return;
    onChange(value + key);
  };

  return (
    <View style={styles.wrap}>
      <PinDots length={maxLength} filled={value.length} error={error} />

      <View style={styles.pad}>
        {KEYS.map((row) => (
          <View key={row.join('-')} style={styles.row}>
            {row.map((key) => {
              if (key === 'bio' && !onBiometric) {
                return <View key={key} style={styles.keyGhost} />;
              }
              const isBack = key === 'back';
              const isBio = key === 'bio';
              return (
                <AnimatedPressable
                  key={key}
                  onPress={() => press(key)}
                  disabled={disabled || (isBio && !onBiometric)}
                  accessibilityLabel={
                    isBack ? 'Delete' : isBio ? biometricLabel : key
                  }
                  scaleTo={0.93}
                  containerStyle={{ flex: 1 }}
                  style={[styles.key, isBio && styles.keySoft]}
                >
                  {isBack ? (
                    <Icon name="backspace" size={26} color={colors.ink} />
                  ) : isBio ? (
                    <Icon name="fingerprint" size={28} color={colors.primary} />
                  ) : (
                    <Text style={styles.keyText}>{key}</Text>
                  )}
                </AnimatedPressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

function makeStyles(colors: ColorTokens) {
  return {
    wrap: {
      alignItems: 'center' as const,
      gap: space.xl,
      width: '100%' as unknown as number,
    },
    pad: {
      width: '100%' as unknown as number,
      maxWidth: 320,
      gap: space.sm,
    },
    row: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      gap: space.sm,
    },
    key: {
      flex: 1,
      aspectRatio: 1.35,
      maxHeight: 64,
      borderRadius: radius.xl,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    keySoft: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primaryCardBorder,
    },
    keyPressed: {
      opacity: 0.88,
      transform: [{ scale: 0.97 }],
    },
    keyGhost: {
      flex: 1,
      aspectRatio: 1.35,
      maxHeight: 64,
    },
    keyText: {
      fontFamily: fonts.bold,
      fontSize: 26,
      color: colors.ink,
      letterSpacing: -0.4,
    },
  };
}
