import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/api/notifications';
import { Icon, IconBubble, type IconName } from '@/components/Icon';
import { Chip, Empty, Loading, Screen } from '@/components/ui';
import {
  fonts,
  radius,
  space,
  useTheme,
  type ColorTokens,
  type ShadowTokens,
} from '@/theme';
import type { ActivityCategory, ActivityNotification } from '@/types/api';
import { formatBothCalendars } from '@/utils/bsDate';
import {
  DEFAULT_NOTIFICATION_CATEGORY_ORDER,
  countByKey,
  sortByUsage,
} from '@/utils/sortCategories';

const CATEGORIES: { key: 'all' | ActivityCategory; label: string; icon: IconName }[] = [
  { key: 'all', label: 'All', icon: 'notifications' },
  { key: 'assets', label: 'Assets', icon: 'inventory-2' },
  { key: 'documents', label: 'Docs', icon: 'folder' },
  { key: 'auth', label: 'Auth', icon: 'login' },
  { key: 'security', label: 'Security', icon: 'security' },
  { key: 'system', label: 'System', icon: 'settings' },
];

function categoryIcon(category: ActivityCategory): IconName {
  switch (category) {
    case 'assets':
      return 'inventory-2';
    case 'documents':
      return 'folder';
    case 'auth':
      return 'login';
    case 'security':
      return 'security';
    default:
      return 'notifications';
  }
}

function categoryTone(
  category: ActivityCategory,
): 'primary' | 'accent' | 'muted' | 'danger' | 'success' {
  switch (category) {
    case 'assets':
      return 'primary';
    case 'documents':
      return 'success';
    case 'auth':
      return 'accent';
    case 'security':
      return 'danger';
    default:
      return 'muted';
  }
}

export default function NotificationsScreen() {
  const { colors, typography, shadows } = useTheme();
  const styles = useMemo(() => makeStyles(colors, shadows), [colors, shadows]);
  const qc = useQueryClient();
  const [category, setCategory] = useState<'all' | ActivityCategory>('all');

  const listQ = useQuery({
    queryKey: ['notifications', { category }],
    queryFn: () =>
      listNotifications({
        category,
        limit: 80,
      }),
    placeholderData: keepPreviousData,
  });

  const allNotifsForCountsQ = useQuery({
    queryKey: ['notifications', { category: 'all' }],
    queryFn: () => listNotifications({ category: 'all', limit: 80 }),
  });

  const sortedCategories = useMemo(() => {
    const counts = countByKey(
      allNotifsForCountsQ.data?.notifications,
      (n) => n.category,
    );
    return sortByUsage(
      CATEGORIES,
      (c) => c.key,
      counts,
      DEFAULT_NOTIFICATION_CATEGORY_ORDER,
    );
  }, [allNotifsForCountsQ.data?.notifications]);

  const markOne = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAll = useMutation({
    mutationFn: () =>
      markAllNotificationsRead(category === 'all' ? undefined : category),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const items = listQ.data?.notifications ?? [];
  const unreadCount = listQ.data?.unreadCount ?? 0;
  const counts = listQ.data?.categoryCounts ?? {};
  const initialLoading = listQ.isLoading && !listQ.data;

  const onOpen = (item: ActivityNotification) => {
    if (!item.read) markOne.mutate(item._id || item.id || '');
    if (item.entityType === 'asset' && item.entityId) {
      router.push(`/(app)/asset/${item.entityId}`);
    } else if (item.entityType === 'document' && item.entityId) {
      router.push(`/(app)/documents/${item.entityId}`);
    }
  };

  return (
    <Screen padded={false} style={{ paddingTop: 0 }}>
      <View style={styles.headerPad}>
        <View style={styles.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={typography.caption}>
              {unreadCount > 0
                ? `${unreadCount} unread · operation log`
                : 'Operation log by category'}
            </Text>
          </View>
          {unreadCount > 0 ? (
            <Pressable
              onPress={() => markAll.mutate()}
              style={({ pressed }) => [styles.markAll, pressed && { opacity: 0.85 }]}
            >
              <Text style={styles.markAllText}>Mark all read</Text>
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {sortedCategories.map((c) => {
            const count = c.key === 'all'
              ? Object.values(counts).reduce((s, n) => s + n, 0)
              : counts[c.key] ?? 0;
            return (
              <Chip
                key={c.key}
                label={count > 0 ? `${c.label} (${count})` : c.label}
                icon={c.icon}
                active={category === c.key}
                onPress={() => setCategory(c.key)}
              />
            );
          })}
        </ScrollView>
      </View>

      {initialLoading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Loading label="Loading notifications…" />
        </View>
      ) : (
      <FlatList
        data={items}
        keyExtractor={(item) => item._id || item.id || `${item.action}-${item.createdAt}`}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={listQ.isFetching && !listQ.isLoading && !listQ.isPlaceholderData}
            onRefresh={() => void listQ.refetch()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListEmptyComponent={
          listQ.isFetching ? (
            <Loading label="Updating…" />
          ) : (
            <Empty
              title="No notifications yet"
              body="Create, edit, delete assets or sign in — every operation is logged here."
              icon="notifications-none"
            />
          )
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => onOpen(item)}
            style={({ pressed }) => [
              styles.row,
              !item.read && styles.rowUnread,
              pressed && { opacity: 0.92 },
            ]}
          >
            <IconBubble
              name={categoryIcon(item.category)}
              size="sm"
              tone={categoryTone(item.category)}
            />
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={styles.rowTitleLine}>
                <Text style={typography.h3} numberOfLines={1}>
                  {item.title}
                </Text>
                {!item.read ? <View style={styles.dot} /> : null}
              </View>
              <Text style={[typography.caption, { marginTop: 2 }]} numberOfLines={2}>
                {item.message}
              </Text>
              <Text style={[typography.helper, { marginTop: 4 }]}>
                {item.category.toUpperCase()}
                {item.createdAt ? ` · ${formatBothCalendars(item.createdAt)}` : ''}
              </Text>
            </View>
            {(item.entityType === 'asset' || item.entityType === 'document') &&
            item.entityId ? (
              <Icon name="chevron-right" size={20} color={colors.subtle} />
            ) : null}
          </Pressable>
        )}
      />
      )}
    </Screen>
  );
}

function makeStyles(colors: ColorTokens, shadows: ShadowTokens) {
  return {
    headerPad: {
      paddingHorizontal: space.xl,
      paddingTop: space.sm,
      paddingBottom: space.md,
    },
    topRow: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: space.md,
      marginBottom: space.md,
    },
    markAll: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: radius.full,
      backgroundColor: colors.primaryContainer,
    },
    markAllText: {
      fontFamily: fonts.semibold,
      fontSize: 12,
      color: colors.onPrimaryContainer,
    },
    chips: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      paddingRight: space.xl,
    },
    listContent: {
      paddingHorizontal: space.xl,
      paddingBottom: space['3xl'],
      flexGrow: 1,
    },
    row: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: space.md,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: space.md,
      marginBottom: space.sm,
      ...shadows.shadowCard,
    },
    rowUnread: {
      borderColor: colors.primary,
      backgroundColor: colors.surfaceMuted,
    },
    rowTitleLine: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: space.sm,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.primary,
    },
  };
}
