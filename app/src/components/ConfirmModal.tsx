import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Pressable,
  Text,
  View,
} from 'react-native';
import { IconBubble, type IconName } from '@/components/Icon';
import { fonts, radius, space, useTheme } from '@/theme';

type Props = {
  visible: boolean;
  title: string;
  message?: string;
  icon?: IconName;
  tone?: 'primary' | 'danger';
  cancelLabel?: string;
  confirmLabel?: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Teal-themed animated confirmation modal (fade + scale). */
export function ConfirmModal({
  visible,
  title,
  message,
  icon,
  tone = 'primary',
  cancelLabel = 'Cancel',
  confirmLabel = 'Confirm',
  loading = false,
  onCancel,
  onConfirm,
}: Props) {
  const { colors, shadows } = useTheme();
  const [mounted, setMounted] = useState(visible);
  const anim = useRef(new Animated.Value(visible ? 1 : 0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.parallel([
        Animated.timing(anim, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.timing(anim, {
        toValue: 0,
        duration: 140,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setMounted(false);
      });
    }
  }, [visible, anim]);

  if (!mounted) return null;

  const isDanger = tone === 'danger';
  const resolvedIcon: IconName =
    icon ?? (isDanger ? 'delete-outline' : 'help-outline');

  const cardScale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1],
  });

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => {
        if (!loading) onCancel();
      }}
    >
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: space.xl,
        }}
      >
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: colors.overlay,
            opacity: anim,
          }}
        >
          <Pressable
            style={{ flex: 1 }}
            onPress={() => {
              if (!loading) onCancel();
            }}
            accessibilityLabel="Dismiss dialog"
          />
        </Animated.View>

        <Animated.View
          style={{
            width: '100%',
            maxWidth: 360,
            backgroundColor: colors.surface,
            borderRadius: 24,
            borderWidth: 1,
            borderColor: colors.border,
            padding: space.xl,
            opacity: anim,
            transform: [{ scale: cardScale }],
            ...shadows.shadowRaised,
          }}
        >
          <View style={{ alignItems: 'center' }}>
            <IconBubble
              name={resolvedIcon}
              size="md"
              tone={isDanger ? 'danger' : 'primary'}
            />
            <Text
              style={{
                fontFamily: fonts.extrabold,
                fontSize: 19,
                letterSpacing: -0.3,
                color: colors.ink,
                textAlign: 'center',
                marginTop: space.md,
              }}
            >
              {title}
            </Text>
            {message ? (
              <Text
                style={{
                  fontFamily: fonts.regular,
                  fontSize: 14,
                  lineHeight: 20,
                  color: colors.muted,
                  textAlign: 'center',
                  marginTop: space.xs,
                }}
              >
                {message}
              </Text>
            ) : null}
          </View>

          <View
            style={{
              flexDirection: 'row',
              gap: space.sm,
              marginTop: space.xl,
            }}
          >
            <Pressable
              onPress={onCancel}
              disabled={loading}
              style={({ pressed }) => [
                {
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingVertical: 13,
                  borderRadius: radius.lg,
                  backgroundColor: colors.surfaceContainerHigh,
                  borderWidth: 1,
                  borderColor: colors.border,
                },
                pressed && { opacity: 0.88 },
                loading && { opacity: 0.6 },
              ]}
            >
              <Text
                style={{
                  fontFamily: fonts.semibold,
                  fontSize: 14,
                  color: colors.ink,
                }}
              >
                {cancelLabel}
              </Text>
            </Pressable>

            <Pressable
              onPress={onConfirm}
              disabled={loading}
              style={({ pressed }) => [
                {
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingVertical: 13,
                  borderRadius: radius.lg,
                  backgroundColor: isDanger ? colors.danger : colors.primary,
                },
                pressed && { opacity: 0.9, transform: [{ scale: 0.985 }] },
                loading && { opacity: 0.7 },
              ]}
            >
              {loading ? (
                <ActivityIndicator
                  size="small"
                  color={isDanger ? colors.onDanger : colors.onPrimary}
                />
              ) : (
                <Text
                  style={{
                    fontFamily: fonts.bold,
                    fontSize: 14,
                    color: isDanger ? colors.onDanger : colors.onPrimary,
                  }}
                >
                  {confirmLabel}
                </Text>
              )}
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
