import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconBubble } from '@/components/Icon';
import { fonts, radius, space, useTheme } from '@/theme';
import type { PhotoSource } from '@/utils/pickMedia';

type Props = {
  visible: boolean;
  onClose: () => void;
  onSelect: (source: PhotoSource) => void;
};

/** Bottom sheet: Camera / Gallery — no system Alert. */
export function PhotoSourceSheet({ visible, onClose, onSelect }: Props) {
  const { colors, shadows } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          style={{
            ...StyleFill,
            backgroundColor: colors.overlay,
          }}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Dismiss"
        />

        <View
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingHorizontal: space.xl,
            paddingTop: space.md,
            paddingBottom: Math.max(insets.bottom, space.lg) + space.sm,
            borderTopWidth: 1,
            borderColor: colors.border,
            ...shadows.shadowRaised,
          }}
        >
          <View
            style={{
              alignSelf: 'center',
              width: 40,
              height: 4,
              borderRadius: 2,
              backgroundColor: colors.outlineVariant,
              marginBottom: space.lg,
            }}
          />

          <Text
            style={{
              fontFamily: fonts.extrabold,
              fontSize: 20,
              letterSpacing: -0.3,
              color: colors.ink,
            }}
          >
            Add photo
          </Text>
          <Text
            style={{
              fontFamily: fonts.regular,
              fontSize: 14,
              lineHeight: 20,
              color: colors.muted,
              marginTop: 6,
              marginBottom: space.xl,
            }}
          >
            Capture with camera or pick from your gallery. This becomes the asset icon.
          </Text>

          <View style={{ gap: space.sm }}>
            <Pressable
              onPress={() => onSelect('camera')}
              style={({ pressed }) => [
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  paddingVertical: space.md,
                  paddingHorizontal: space.md,
                  borderRadius: radius.xl,
                  borderWidth: 1.5,
                  borderColor: colors.primaryCardBorder,
                  backgroundColor: colors.primarySoft,
                },
                pressed && { opacity: 0.92, transform: [{ scale: 0.99 }] },
              ]}
            >
              <IconBubble name="photo-camera" size="md" tone="primary" />
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: colors.ink }}>
                  Camera
                </Text>
                <Text
                  style={{
                    fontFamily: fonts.regular,
                    fontSize: 12,
                    color: colors.muted,
                    marginTop: 2,
                  }}
                >
                  Take a new photo now
                </Text>
              </View>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.primary }}>
                Open
              </Text>
            </Pressable>

            <Pressable
              onPress={() => onSelect('gallery')}
              style={({ pressed }) => [
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  paddingVertical: space.md,
                  paddingHorizontal: space.md,
                  borderRadius: radius.xl,
                  borderWidth: 1.5,
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceMuted,
                },
                pressed && { opacity: 0.92, transform: [{ scale: 0.99 }] },
              ]}
            >
              <IconBubble name="photo-library" size="md" tone="muted" />
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: colors.ink }}>
                  Gallery
                </Text>
                <Text
                  style={{
                    fontFamily: fonts.regular,
                    fontSize: 12,
                    color: colors.muted,
                    marginTop: 2,
                  }}
                >
                  Choose an existing image
                </Text>
              </View>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.primary }}>
                Open
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={onClose}
            style={({ pressed }) => [
              {
                marginTop: space.lg,
                alignItems: 'center',
                paddingVertical: space.md,
                borderRadius: radius.lg,
                backgroundColor: colors.surfaceContainerHigh,
              },
              pressed && { opacity: 0.9 },
            ]}
          >
            <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.muted }}>
              Cancel
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const StyleFill = {
  position: 'absolute' as const,
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
};
