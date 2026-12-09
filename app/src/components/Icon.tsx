import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ComponentProps } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { radius, useTheme } from '@/theme';

export type IconName = ComponentProps<typeof MaterialIcons>['name'];

type Props = {
  name: IconName;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
};

/** Material Icons (M3-friendly defaults). */
export function Icon({ name, size = 22, color, style }: Props) {
  const { colors } = useTheme();
  return <MaterialIcons name={name} size={size} color={color ?? colors.ink} style={style} />;
}

type IconBubbleProps = {
  name: IconName;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'primary' | 'accent' | 'muted' | 'danger' | 'success' | 'surface';
};

const bubbleSizes = {
  sm: { box: 36, icon: 18 },
  md: { box: 44, icon: 22 },
  lg: { box: 56, icon: 28 },
} as const;

/** M3 tonal icon container */
export function IconBubble({ name, size = 'md', tone = 'primary' }: IconBubbleProps) {
  const { colors } = useTheme();
  const s = bubbleSizes[size];
  const tones = {
    primary: { bg: colors.primaryContainer, fg: colors.onPrimaryContainer },
    accent: { bg: colors.accentContainer, fg: colors.onAccentContainer },
    muted: { bg: colors.surfaceContainerHigh, fg: colors.muted },
    danger: { bg: colors.dangerContainer, fg: colors.danger },
    success: { bg: colors.successContainer, fg: colors.success },
    surface: { bg: colors.surface, fg: colors.primary },
  } as const;
  const t = tones[tone];
  return (
    <View
      style={{
        width: s.box,
        height: s.box,
        borderRadius: radius.full,
        backgroundColor: t.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={name} size={s.icon} color={t.fg} />
    </View>
  );
}
