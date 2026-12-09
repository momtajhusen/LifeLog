import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconBubble, type IconName } from '@/components/Icon';
import { AnimatedPressable } from '@/components/Motion';
import {
  fonts,
  radius,
  space,
  useTheme,
  type ColorTokens,
  type ShadowTokens,
} from '@/theme';
import { ANIM_DURATION, EASE_OUT } from '@/theme/animations';

function useUiStyles() {
  const { colors, shadows, typography } = useTheme();
  const styles = useMemo(() => createUiStyles(colors, shadows), [colors, shadows]);
  return { colors, shadows, typography, styles };
}

function createUiStyles(c: ColorTokens, shadows: ShadowTokens) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    scrollContent: { flexGrow: 1 },
    section: {
      marginTop: space['2xl'],
    },
    brandMark: {
      backgroundColor: c.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    card: {
      backgroundColor: c.surface,
      borderRadius: radius.xl,
      padding: space.xl,
      borderWidth: 1,
      borderColor: c.border,
    },
    cardPrimary: {
      backgroundColor: c.primaryCard,
      borderColor: c.primaryCardBorder,
    },
    cardAccent: {
      backgroundColor: c.accentContainer,
      borderColor: c.accentBorder,
    },
    cardMuted: {
      backgroundColor: c.surfaceMuted,
      borderColor: c.border,
    },
    bentoRow: {
      flexDirection: 'row',
      gap: space.md,
      marginTop: space.md,
    },
    bento: {
      flex: 1,
      backgroundColor: c.surface,
      borderRadius: radius.xl,
      padding: space.lg,
      borderWidth: 1,
      borderColor: c.border,
      minHeight: 112,
    },
    bentoWide: {
      flex: undefined,
      width: '100%',
      marginTop: space.lg,
    },
    fieldWrap: { marginBottom: space.xs },
    inputRow: { position: 'relative', justifyContent: 'center' },
    input: {
      backgroundColor: c.inputFill,
      borderWidth: 1.5,
      borderColor: c.borderStrong,
      borderRadius: radius.md,
      paddingHorizontal: space.lg,
      paddingVertical: 12,
      fontSize: 16,
      lineHeight: 22,
      fontFamily: fonts.regular,
      color: c.ink,
      minHeight: 48,
    },
    selectTrigger: {
      backgroundColor: c.inputFill,
      borderWidth: 1.5,
      borderColor: c.borderStrong,
      borderRadius: radius.md,
      paddingHorizontal: space.md,
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    selectTriggerInner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
      paddingRight: space.sm,
    },
    selectValue: {
      fontFamily: fonts.regular,
      fontSize: 16,
      color: c.ink,
      flex: 1,
    },
    selectBackdrop: {
      flex: 1,
      backgroundColor: c.overlay,
      justifyContent: 'flex-end',
    },
    selectSheet: {
      backgroundColor: c.surface,
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      paddingHorizontal: space.xl,
      paddingTop: space.md,
      paddingBottom: space['2xl'],
      ...shadows.shadowRaised,
    },
    selectSheetHandle: {
      alignSelf: 'center',
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: c.outlineVariant,
      marginBottom: space.md,
    },
    selectRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 14,
      paddingHorizontal: space.md,
      borderRadius: radius.md,
      marginBottom: 4,
    },
    selectRowActive: {
      backgroundColor: c.primaryContainer,
    },
    selectCancel: {
      alignItems: 'center',
      paddingVertical: space.md,
      marginTop: space.sm,
    },
    inputWithLeading: { paddingLeft: 48 },
    inputWithEye: { paddingRight: 48 },
    leadingIcon: {
      position: 'absolute',
      left: 14,
      zIndex: 1,
      height: '100%',
      justifyContent: 'center',
    },
    eyeBtn: {
      position: 'absolute',
      right: 12,
      height: '100%',
      justifyContent: 'center',
      paddingHorizontal: 4,
    },
    inputError: { borderColor: c.danger, backgroundColor: c.dangerContainer },
    error: {
      fontFamily: fonts.medium,
      color: c.danger,
      fontSize: 12,
      marginTop: space.xs,
    },
    btn: {
      borderRadius: radius.full,
      paddingVertical: 15,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: space.lg,
      minHeight: 52,
    },
    btnInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    btnPrimary: { backgroundColor: c.primary },
    btnSoft: {
      backgroundColor: c.primaryContainer,
      borderWidth: 1,
      borderColor: c.primaryContainer,
    },
    btnGhost: {
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.borderStrong,
    },
    btnDanger: { backgroundColor: c.danger },
    btnDisabled: { opacity: 0.45 },
    btnText: {
      fontFamily: fonts.bold,
      color: c.onPrimary,
      fontSize: 15,
      letterSpacing: -0.1,
    },
    fab: {
      position: 'absolute',
      right: space.lg,
      bottom: space.md,
      backgroundColor: c.primary,
      borderRadius: radius.lg,
      minHeight: 56,
      minWidth: 56,
      paddingHorizontal: 18,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    fabLabel: {
      fontFamily: fonts.bold,
      color: c.onPrimary,
      fontSize: 14,
    },
    iconBtn: {
      width: 40,
      height: 40,
      borderRadius: radius.full,
      alignItems: 'center',
      justifyContent: 'center',
    },
    listTile: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      paddingVertical: space.md,
    },
    listTileBody: { flex: 1 },
    chip: {
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: radius.full,
      marginRight: space.sm,
      marginBottom: space.sm,
    },
    chipActive: {
      backgroundColor: c.primary,
      borderColor: c.primary,
    },
    chipInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    chipText: {
      fontFamily: fonts.semibold,
      color: c.ink,
      fontSize: 13,
    },
    chipTextActive: { color: c.onPrimary },
    empty: {
      paddingVertical: space['3xl'],
      alignItems: 'center',
      paddingHorizontal: space.xl,
    },
    emptyIconRing: {
      padding: space.sm,
      borderRadius: radius.full,
      backgroundColor: c.surface,
    },
    loading: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: space['3xl'],
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: c.border,
      marginVertical: space.lg,
    },
  });
}

export function Screen({
  children,
  style,
  scroll,
  padded = true,
  /** When true, pad for the status bar (auth/lock). Under nav headers leave false. */
  safeTop = false,
  /**
   * When false, do not add home-indicator inset (tab screens already have a tab bar).
   * Double bottom inset was creating a large empty gap and clipping list content.
   */
  safeBottom = true,
  refreshing,
  onRefresh,
}: {
  children: ReactNode;
  style?: ViewStyle;
  scroll?: boolean;
  padded?: boolean;
  safeTop?: boolean;
  safeBottom?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { colors, styles } = useUiStyles();
  const pad = {
    paddingTop: safeTop ? insets.top + space.sm : space.sm,
    paddingBottom: (safeBottom ? insets.bottom : 0) + space.xl,
    paddingHorizontal: padded ? space.xl : 0,
  };

  const refreshControl =
    onRefresh != null ? (
      <RefreshControl
        refreshing={Boolean(refreshing)}
        onRefresh={onRefresh}
        tintColor={colors.primary}
        colors={[colors.primary]}
      />
    ) : undefined;

  const body = scroll ? (
    <ScrollView
      style={[styles.screen, style]}
      contentContainerStyle={[pad, styles.scrollContent]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.screen, pad, style]}>{children}</View>
  );

  return <FadeIn>{body}</FadeIn>;
}

/** Subtle Reanimated fade + slide entrance for screens and panels */
export function FadeIn({
  children,
  duration = ANIM_DURATION.normal,
}: {
  children: ReactNode;
  duration?: number;
}) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(6);

  useEffect(() => {
    opacity.value = withTiming(1, { duration, easing: EASE_OUT });
    translateY.value = withTiming(0, { duration, easing: EASE_OUT });
  }, [duration, opacity, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    flex: 1,
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return <Reanimated.View style={animStyle}>{children}</Reanimated.View>;
}

/** Vertical block with clear space between screen sections */
export function Section({
  title,
  children,
  style,
}: {
  title?: string;
  children: ReactNode;
  style?: ViewStyle;
}) {
  const { styles } = useUiStyles();
  return (
    <View style={[styles.section, style]}>
      {title ? <SectionLabel>{title}</SectionLabel> : null}
      {children}
    </View>
  );
}

export function BrandMark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const { shadows } = useUiStyles();
  const box = size === 'lg' ? 72 : size === 'sm' ? 40 : 52;
  return (
    <View
      style={[
        {
          width: box,
          height: box,
          borderRadius: box * 0.28,
          overflow: 'hidden',
        },
        shadows.shadowRaised,
      ]}
    >
      <Image
        source={require('../../assets/images/splash-icon.png')}
        style={{ width: box, height: box }}
        accessibilityLabel="LifeLog"
      />
    </View>
  );
}

export function Title({ children }: { children: ReactNode }) {
  const { typography } = useUiStyles();
  return <Text style={typography.h1}>{children}</Text>;
}

export function Subtitle({ children }: { children: ReactNode }) {
  const { typography } = useUiStyles();
  return <Text style={[typography.bodyMuted, { marginTop: space.sm }]}>{children}</Text>;
}

export function SectionLabel({ children }: { children: ReactNode }) {
  const { typography } = useUiStyles();
  return <Text style={[typography.micro, { marginBottom: space.md }]}>{children}</Text>;
}

export function Card({
  children,
  style,
  tone = 'default',
  elevated = true,
  animate = true,
}: {
  children: ReactNode;
  style?: ViewStyle;
  tone?: 'default' | 'primary' | 'accent' | 'muted';
  elevated?: boolean;
  animate?: boolean;
}) {
  const { shadows, styles } = useUiStyles();
  const scale = useSharedValue(animate ? 0.985 : 1);
  const opacity = useSharedValue(animate ? 0 : 1);

  useEffect(() => {
    if (!animate) return;
    scale.value = withTiming(1, { duration: ANIM_DURATION.normal, easing: EASE_OUT });
    opacity.value = withTiming(1, { duration: ANIM_DURATION.normal, easing: EASE_OUT });
  }, [animate, scale, opacity]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Reanimated.View
      style={[
        styles.card,
        elevated && shadows.shadowCard,
        tone === 'primary' && styles.cardPrimary,
        tone === 'accent' && styles.cardAccent,
        tone === 'muted' && styles.cardMuted,
        style,
        animate && animStyle,
      ]}
    >
      {children}
    </Reanimated.View>
  );
}

export function BentoTile({
  children,
  style,
  span = 1,
  tone = 'default',
  onPress,
}: {
  children: ReactNode;
  style?: ViewStyle;
  span?: 1 | 2;
  tone?: 'default' | 'primary' | 'accent' | 'muted';
  onPress?: () => void;
}) {
  const { shadows, styles } = useUiStyles();
  const body = (
    <View
      style={[
        styles.bento,
        shadows.shadowCard,
        span === 2 && styles.bentoWide,
        tone === 'primary' && styles.cardPrimary,
        tone === 'accent' && styles.cardAccent,
        tone === 'muted' && styles.cardMuted,
        style,
      ]}
    >
      {children}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        { flex: span === 2 ? undefined : 1 },
        pressed && { opacity: 0.94, transform: [{ scale: 0.99 }] },
      ]}
    >
      {body}
    </Pressable>
  );
}

export function BentoRow({ children }: { children: ReactNode }) {
  const { styles } = useUiStyles();
  return <View style={styles.bentoRow}>{children}</View>;
}

export function Label({
  children,
  hint,
  first,
  compact,
}: {
  children: ReactNode;
  hint?: string;
  first?: boolean;
  compact?: boolean;
}) {
  const { typography } = useUiStyles();
  const top = first ? 0 : compact ? space.md : space.lg;
  return (
    <View style={{ marginTop: top, marginBottom: compact ? 6 : space.sm }}>
      <Text style={typography.label}>{children}</Text>
      {hint ? <Text style={[typography.helper, { marginTop: 2 }]}>{hint}</Text> : null}
    </View>
  );
}

export type SelectOption = { label: string; value: string };

/** Modal dropdown for enum / select fields */
export function SelectField({
  value,
  options,
  onChange,
  placeholder = 'Select…',
  leadingIcon = 'arrow-drop-down',
  error,
}: {
  value?: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  leadingIcon?: IconName;
  error?: string;
}) {
  const { colors, typography, styles } = useUiStyles();
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <View style={styles.fieldWrap}>
      <Pressable
        onPress={() => setOpen(true)}
        style={[styles.selectTrigger, error ? styles.inputError : null]}
      >
        <View style={styles.selectTriggerInner}>
          <Icon name={leadingIcon} size={20} color={colors.muted} />
          <Text
            style={[styles.selectValue, !selected && { color: colors.subtle }]}
            numberOfLines={1}
          >
            {selected?.label ?? placeholder}
          </Text>
        </View>
        <Icon name="expand-more" size={22} color={colors.muted} />
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.selectBackdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.selectSheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.selectSheetHandle} />
            <Text style={[typography.h3, { marginBottom: space.md }]}>Choose an option</Text>
            <FlatList
              data={options}
              keyExtractor={(item) => item.value}
              style={{ maxHeight: 320 }}
              renderItem={({ item }) => {
                const active = item.value === value;
                return (
                  <Pressable
                    onPress={() => {
                      onChange(item.value);
                      setOpen(false);
                    }}
                    style={[styles.selectRow, active && styles.selectRowActive]}
                  >
                    <Text
                      style={[
                        typography.body,
                        active && { fontFamily: fonts.semibold, color: colors.primary },
                      ]}
                    >
                      {item.label}
                    </Text>
                    {active ? <Icon name="check" size={20} color={colors.primary} /> : null}
                  </Pressable>
                );
              }}
            />
            <Pressable onPress={() => setOpen(false)} style={styles.selectCancel}>
              <Text style={{ fontFamily: fonts.semibold, color: colors.muted }}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

export function Field(props: TextInputProps & { error?: string; leadingIcon?: IconName }) {
  const { colors, styles } = useUiStyles();
  const { error, style, secureTextEntry, leadingIcon, ...rest } = props;
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));
  const isPassword = Boolean(secureTextEntry);

  return (
    <View style={styles.fieldWrap}>
      <View style={styles.inputRow}>
        {leadingIcon ? (
          <View style={styles.leadingIcon}>
            <Icon name={leadingIcon} size={20} color={colors.muted} />
          </View>
        ) : null}
        <TextInput
          placeholderTextColor={colors.subtle}
          style={[
            styles.input,
            leadingIcon && styles.inputWithLeading,
            isPassword && styles.inputWithEye,
            error ? styles.inputError : null,
            style,
          ]}
          secureTextEntry={isPassword ? hidden : false}
          autoCapitalize={isPassword ? 'none' : rest.autoCapitalize}
          {...rest}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setHidden((v) => !v)}
            hitSlop={10}
            style={styles.eyeBtn}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
          >
            <Icon
              name={hidden ? 'visibility' : 'visibility-off'}
              size={22}
              color={colors.primary}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  icon,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';
  disabled?: boolean;
  loading?: boolean;
  icon?: IconName;
}) {
  const { colors, shadows, styles } = useUiStyles();
  const resolved = variant === 'secondary' ? 'soft' : variant;
  const soft = resolved === 'ghost' || resolved === 'soft';
  const iconColor =
    resolved === 'danger' || resolved === 'primary' ? colors.onPrimary : colors.primary;

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={disabled || loading}
      scaleTo={0.965}
      style={[
        styles.btn,
        resolved === 'primary' && styles.btnPrimary,
        resolved === 'primary' && shadows.shadowCard,
        resolved === 'ghost' && styles.btnGhost,
        resolved === 'danger' && styles.btnDanger,
        resolved === 'soft' && styles.btnSoft,
        (disabled || loading) && styles.btnDisabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={soft ? colors.primary : colors.white} />
      ) : (
        <View style={styles.btnInner}>
          {icon ? <Icon name={icon} size={18} color={iconColor} /> : null}
          <Text
            style={[
              styles.btnText,
              soft && { color: colors.primary },
              resolved === 'danger' && { color: colors.onDanger },
              resolved === 'ghost' && { color: colors.ink },
            ]}
          >
            {title}
          </Text>
        </View>
      )}
    </AnimatedPressable>
  );
}

export function Fab({
  onPress,
  icon = 'add',
  label,
}: {
  onPress: () => void;
  icon?: IconName;
  label?: string;
}) {
  const { colors, shadows, styles } = useUiStyles();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.fab,
        shadows.shadowFab,
        pressed && { opacity: 0.92, transform: [{ scale: 0.97 }] },
      ]}
    >
      <Icon name={icon} size={24} color={colors.onPrimary} />
      {label ? <Text style={styles.fabLabel}>{label}</Text> : null}
    </Pressable>
  );
}

export function IconButton({
  name,
  onPress,
  tone = 'muted',
  accessibilityLabel,
}: {
  name: IconName;
  onPress: () => void;
  tone?: 'primary' | 'muted' | 'danger';
  accessibilityLabel?: string;
}) {
  const { colors, styles } = useUiStyles();
  const fg =
    tone === 'primary' ? colors.primary : tone === 'danger' ? colors.danger : colors.muted;
  return (
    <AnimatedPressable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      scaleTo={0.9}
      style={styles.iconBtn}
    >
      <Icon name={name} size={22} color={fg} />
    </AnimatedPressable>
  );
}

export function ListTile({
  title,
  subtitle,
  icon,
  onPress,
  trailing,
  tone = 'primary',
}: {
  title: string;
  subtitle?: string;
  icon: IconName;
  onPress?: () => void;
  trailing?: ReactNode;
  tone?: 'primary' | 'accent' | 'muted' | 'danger' | 'success';
}) {
  const { colors, typography, styles } = useUiStyles();
  const body = (
    <View style={styles.listTile}>
      <IconBubble name={icon} tone={tone} size="md" />
      <View style={styles.listTileBody}>
        <Text style={typography.h3}>{title}</Text>
        {subtitle ? (
          <Text style={[typography.caption, { marginTop: 2 }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ??
        (onPress ? <Icon name="chevron-right" size={22} color={colors.subtle} /> : null)}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [pressed && { opacity: 0.88, transform: [{ scale: 0.995 }] }]}
    >
      {body}
    </Pressable>
  );
}

export function Chip({
  label,
  active,
  onPress,
  icon,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  icon?: IconName;
}) {
  const { colors, styles } = useUiStyles();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        active && styles.chipActive,
        pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
      ]}
    >
      <View style={styles.chipInner}>
        {icon ? (
          <Icon name={icon} size={16} color={active ? colors.onPrimary : colors.muted} />
        ) : null}
        <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
      </View>
    </Pressable>
  );
}

export function Empty({
  title,
  body,
  icon = 'inbox',
}: {
  title: string;
  body?: string;
  icon?: IconName;
}) {
  const { shadows, typography, styles } = useUiStyles();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIconRing, shadows.shadowCard]}>
        <IconBubble name={icon} size="lg" tone="muted" />
      </View>
      <Text style={[typography.h2, { marginTop: space.lg, textAlign: 'center' }]}>{title}</Text>
      {body ? (
        <Text style={[typography.bodyMuted, { marginTop: space.sm, textAlign: 'center' }]}>
          {body}
        </Text>
      ) : null}
    </View>
  );
}

export function Loading({ label }: { label?: string }) {
  const { colors, typography, styles } = useUiStyles();
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color={colors.primary} />
      {label ? (
        <Text style={[typography.caption, { marginTop: space.md }]}>{label}</Text>
      ) : null}
    </View>
  );
}

export function Divider() {
  const { styles } = useUiStyles();
  return <View style={styles.divider} />;
}
