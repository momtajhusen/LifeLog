import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { listNotifications } from '@/api/notifications';
import { Icon } from '@/components/Icon';
import { fonts, radius, space, useTheme } from '@/theme';

/** Polished left-aligned nav title */
export function HeaderTitle({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ justifyContent: 'center', maxWidth: 220 }}>
      <Text
        numberOfLines={1}
        style={{
          fontFamily: fonts.extrabold,
          fontSize: 20,
          lineHeight: 26,
          letterSpacing: -0.5,
          color: colors.ink,
        }}
      >
        {children}
      </Text>
    </View>
  );
}

type HeaderActionsProps = {
  /** Hide settings when already on that screen */
  hideSettings?: boolean;
  /** Hide notifications when already on that screen */
  hideNotifications?: boolean;
};

/** Right-side header actions: notifications + settings */
export function HeaderActions({
  hideSettings = false,
  hideNotifications = false,
}: HeaderActionsProps = {}) {
  const { colors } = useTheme();
  const unreadQ = useQuery({
    queryKey: ['notifications', { category: 'all', unreadPeek: true }],
    queryFn: () => listNotifications({ limit: 1 }),
    staleTime: 30_000,
  });
  const unread = unreadQ.data?.unreadCount ?? 0;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginRight: space.sm,
      }}
    >
      {!hideNotifications ? (
        <Pressable
          onPress={() => router.push('/(app)/notifications')}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: pressed ? colors.surfaceContainerHigh : colors.surfaceMuted,
              borderColor: colors.border,
            },
          ]}
        >
          <Icon name="notifications-none" size={20} color={colors.ink} />
          {unread > 0 ? (
            <View
              style={{
                position: 'absolute',
                top: 6,
                right: 6,
                minWidth: 16,
                height: 16,
                borderRadius: 8,
                backgroundColor: colors.danger,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 3,
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.bold,
                  fontSize: 9,
                  color: colors.white,
                  lineHeight: 11,
                }}
              >
                {unread > 9 ? '9+' : unread}
              </Text>
            </View>
          ) : null}
        </Pressable>
      ) : null}

      {!hideSettings ? (
        <Pressable
          onPress={() => router.push('/(app)/settings')}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Settings"
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: pressed ? colors.surfaceContainerHigh : colors.surfaceMuted,
              borderColor: colors.border,
            },
          ]}
        >
          <Icon name="settings" size={20} color={colors.ink} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = {
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
};

/** Shared screenOptions bits for Stack / Tabs */
export function useAppHeaderOptions() {
  const { colors } = useTheme();
  return {
    headerTitle: ({ children }: { children: string }) => <HeaderTitle>{children}</HeaderTitle>,
    headerRight: () => <HeaderActions />,
    headerTitleAlign: 'left' as const,
    headerTintColor: colors.primary,
    headerShadowVisible: false,
  };
}
