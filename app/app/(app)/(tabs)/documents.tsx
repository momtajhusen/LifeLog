import AsyncStorage from '@react-native-async-storage/async-storage';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';
import Sortable, { type SortableGridRenderItem } from 'react-native-sortables';
import { listDocuments } from '@/api/documents';
import { Icon, IconBubble, type IconName } from '@/components/Icon';
import { AnimatedListItem } from '@/components/Motion';
import { Chip, Empty, Fab, Field, Loading, Screen } from '@/components/ui';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useOrderedList } from '@/hooks/useOrderedList';
import {
  fonts,
  radius,
  space,
  useTheme,
  type ColorTokens,
  type ShadowTokens,
} from '@/theme';
import type { DocumentCategory, VaultDocument } from '@/types/api';
import { formatBothCalendars } from '@/utils/bsDate';
import { documentFilesOf, isImageFile } from '@/utils/documentFiles';
import {
  DEFAULT_DOC_CATEGORY_ORDER,
  sortByUsage,
} from '@/utils/sortCategories';

const VIEW_KEY = 'lifelog.documents.viewMode';
const ORDER_KEY = 'lifelog.documents.order';
type ViewMode = 'list' | 'card';

const CATEGORIES: { key: 'all' | DocumentCategory; label: string; icon: IconName }[] = [
  { key: 'all', label: 'All', icon: 'folder' },
  { key: 'land', label: 'Land', icon: 'landscape' },
  { key: 'identity', label: 'ID', icon: 'badge' },
  { key: 'vehicle', label: 'Vehicle', icon: 'directions-car' },
  { key: 'insurance', label: 'Insurance', icon: 'health-and-safety' },
  { key: 'investment', label: 'Invest', icon: 'trending-up' },
  { key: 'receipt', label: 'Receipt', icon: 'receipt' },
  { key: 'other', label: 'Other', icon: 'description' },
];

function docIcon(doc: VaultDocument): IconName {
  if (doc.mimeType?.includes('pdf')) return 'picture-as-pdf';
  if (doc.mimeType?.startsWith('image/')) return 'image';
  switch (doc.category) {
    case 'land':
      return 'landscape';
    case 'identity':
      return 'badge';
    case 'vehicle':
      return 'directions-car';
    case 'insurance':
      return 'health-and-safety';
    case 'investment':
      return 'trending-up';
    case 'receipt':
      return 'receipt';
    default:
      return 'description';
  }
}

export default function DocumentsScreen() {
  const { colors, typography, shadows } = useTheme();
  const styles = useMemo(() => makeStyles(colors, shadows), [colors, shadows]);
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const params = useLocalSearchParams<{ category?: DocumentCategory }>();
  const [category, setCategory] = useState<'all' | DocumentCategory>(
    params.category ?? 'all',
  );

  useEffect(() => {
    if (params.category) setCategory(params.category);
  }, [params.category]);
  const [q, setQ] = useState('');
  const debouncedQ = useDebouncedValue(q, 300);
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  useEffect(() => {
    void AsyncStorage.getItem(VIEW_KEY).then((v) => {
      if (v === 'list' || v === 'card') setViewMode(v);
    });
  }, []);

  const setMode = (mode: ViewMode) => {
    setViewMode(mode);
    void AsyncStorage.setItem(VIEW_KEY, mode);
  };

  const listQ = useQuery({
    queryKey: ['documents', { category, q: debouncedQ.trim() }],
    queryFn: () =>
      listDocuments({
        category,
        q: debouncedQ.trim() || undefined,
        limit: 80,
      }),
    placeholderData: keepPreviousData,
  });

  const docs = listQ.data?.documents ?? [];
  const { ordered, onReorder } = useOrderedList(ORDER_KEY, docs);
  const counts = listQ.data?.categoryCounts ?? {};
  const initialLoading = listQ.isLoading && !listQ.data;

  const renderItem = useCallback<SortableGridRenderItem<VaultDocument>>(
    ({ item, index }) => {
      const files = documentFilesOf(item);
      const cover = files[0];
      const coverImage = cover ? isImageFile(cover) : false;
      const count = files.length || item.fileCount || 0;

      if (viewMode === 'card') {
        return (
          <AnimatedListItem index={index}>
          <Pressable
            onPress={() => router.push(`/(app)/documents/${item._id}`)}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}
          >
            <View style={styles.cardMedia}>
              {coverImage && cover?.uri ? (
                <Image source={{ uri: cover.uri }} style={styles.cardImage} resizeMode="cover" />
              ) : (
                <View style={styles.cardPlaceholder}>
                  <IconBubble name={docIcon(item)} size="lg" tone="muted" />
                </View>
              )}
              {count > 1 ? (
                <View style={styles.countBadge}>
                  <Text style={styles.countBadgeText}>{count}</Text>
                </View>
              ) : null}
            </View>
            <View style={styles.cardBody}>
              <Text style={typography.h3} numberOfLines={2}>
                {item.title}
              </Text>
              <Text style={[typography.caption, { marginTop: 4 }]} numberOfLines={1}>
                {item.updatedAt ? formatBothCalendars(item.updatedAt) : '—'}
              </Text>
            </View>
          </Pressable>
          </AnimatedListItem>
        );
      }

      return (
        <AnimatedListItem index={index}>
        <Pressable
          onPress={() => router.push(`/(app)/documents/${item._id}`)}
          style={({ pressed }) => [styles.row, pressed && { opacity: 0.92 }]}
        >
          {coverImage && cover?.uri ? (
            <Image source={{ uri: cover.uri }} style={styles.thumb} resizeMode="cover" />
          ) : (
            <IconBubble name={docIcon(item)} size="md" tone="primary" />
          )}
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={typography.h3} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={[typography.caption, { marginTop: 4 }]} numberOfLines={1}>
              {item.updatedAt ? formatBothCalendars(item.updatedAt) : '—'}
              {count > 1 ? ` · ${count} files` : ''}
            </Text>
          </View>
          <Icon name="drag-indicator" size={20} color={colors.subtle} />
        </Pressable>
        </AnimatedListItem>
      );
    },
    [colors.subtle, styles, typography, viewMode],
  );

  return (
    <Screen padded={false} safeBottom={false} style={{ paddingTop: 0, paddingBottom: 0 }}>
      <View style={styles.headerPad}>
        <View style={styles.searchRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Field
              leadingIcon="search"
              placeholder="Search title…"
              value={q}
              onChangeText={setQ}
            />
          </View>
          <View style={styles.viewToggle}>
            <Pressable
              onPress={() => setMode('list')}
              style={[styles.toggleBtn, viewMode === 'list' && styles.toggleBtnActive]}
              accessibilityLabel="List view"
            >
              <Icon
                name="view-list"
                size={18}
                color={viewMode === 'list' ? colors.onPrimaryContainer : colors.muted}
              />
            </Pressable>
            <Pressable
              onPress={() => setMode('card')}
              style={[styles.toggleBtn, viewMode === 'card' && styles.toggleBtnActive]}
              accessibilityLabel="Card view"
            >
              <Icon
                name="grid-view"
                size={18}
                color={viewMode === 'card' ? colors.onPrimaryContainer : colors.muted}
              />
            </Pressable>
          </View>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.chips}
        >
          {sortByUsage(
            CATEGORIES,
            (c) => c.key,
            counts,
            DEFAULT_DOC_CATEGORY_ORDER,
          ).map((c) => {
            const count =
              c.key === 'all'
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
          <Loading label="Loading documents…" />
        </View>
      ) : ordered.length === 0 ? (
        <View style={{ flex: 1, paddingHorizontal: space.xl }}>
          {listQ.isFetching ? (
            <Loading label="Updating…" />
          ) : (
            <Empty
              title="Document vault is empty"
              body="Add PDFs or photos of land papers, IDs, and receipts."
              icon="folder-open"
            />
          )}
        </View>
      ) : (
        <Animated.ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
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
        >
          <Sortable.Grid
            key={viewMode}
            columns={viewMode === 'card' ? 2 : 1}
            data={ordered}
            renderItem={renderItem}
            keyExtractor={(item) => item._id || item.id || item.fileName}
            rowGap={space.sm}
            columnGap={space.sm}
            dragActivationDelay={350}
            scrollableRef={scrollRef}
            onDragEnd={({ data }) => onReorder(data)}
          />
        </Animated.ScrollView>
      )}

      <Fab
        icon="upload-file"
        label="Add"
        onPress={() => router.push('/(app)/documents/new')}
      />
    </Screen>
  );
}

function makeStyles(colors: ColorTokens, shadows: ShadowTokens) {
  return {
    headerPad: {
      paddingHorizontal: space.xl,
      paddingTop: space.xs,
      paddingBottom: space.xs,
    },
    searchRow: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: space.sm,
    },
    viewToggle: {
      flexDirection: 'row' as const,
      backgroundColor: colors.surfaceMuted,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 2,
    },
    toggleBtn: {
      width: 36,
      height: 32,
      borderRadius: radius.sm,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    toggleBtnActive: {
      backgroundColor: colors.primaryContainer,
    },
    chips: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      marginTop: space.md,
      paddingRight: space.xl,
    },
    listContent: {
      paddingHorizontal: space.xl,
      paddingBottom: 100,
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
      ...shadows.shadowCard,
    },
    thumb: {
      width: 44,
      height: 44,
      borderRadius: radius.md,
      backgroundColor: colors.surfaceContainerHigh,
      borderWidth: 1,
      borderColor: colors.border,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden' as const,
      ...shadows.shadowCard,
    },
    cardMedia: {
      height: 120,
      backgroundColor: colors.surfaceMuted,
      position: 'relative' as const,
    },
    cardImage: {
      width: '100%' as const,
      height: '100%' as const,
    },
    cardPlaceholder: {
      flex: 1,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      height: 120,
    },
    countBadge: {
      position: 'absolute' as const,
      top: 8,
      right: 8,
      minWidth: 24,
      height: 24,
      borderRadius: 12,
      paddingHorizontal: 6,
      backgroundColor: 'rgba(11,18,32,0.72)',
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    countBadgeText: {
      fontFamily: fonts.bold,
      fontSize: 11,
      color: '#F8FAFC',
    },
    cardBody: {
      padding: space.md,
    },
  };
}
