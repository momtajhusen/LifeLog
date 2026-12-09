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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Sortable, { type SortableGridRenderItem } from 'react-native-sortables';
import { listAssets, listAssetTypes } from '@/api/assets';
import { AssetThumb } from '@/components/AssetThumb';
import { Icon, IconBubble, type IconName } from '@/components/Icon';
import { AnimatedListItem } from '@/components/Motion';
import { Empty, Fab, Field, Loading, Screen } from '@/components/ui';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useOrderedList } from '@/hooks/useOrderedList';
import {
  fonts,
  radius,
  space,
  useTheme,
  type ColorTokens,
  type ShadowTokens,
  type TypographyTokens,
} from '@/theme';
import type { Asset } from '@/types/api';
import { typeIcon } from '@/utils/assetIcons';
import { firstImageUri } from '@/utils/assetMedia';
import { formatNpr } from '@/utils/money';
import {
  DEFAULT_ASSET_TYPE_ORDER,
  countByKey,
  sortByUsage,
} from '@/utils/sortCategories';
import { formatRopani, formatTola } from '@/utils/units';

const VIEW_KEY = 'lifelog.assets.viewMode';
const ORDER_KEY = 'lifelog.assets.order';
type ViewMode = 'list' | 'card';

const STATUS_OPTS: { s: string | undefined; label: string; icon: IconName }[] = [
  { s: 'active', label: 'Active', icon: 'check-circle' },
  { s: 'sold', label: 'Sold', icon: 'shopping-bag' },
  { s: 'archived', label: 'Archived', icon: 'archive' },
  { s: undefined, label: 'All', icon: 'filter-list' },
];

export default function AssetsScreen() {
  const { colors, typography, shadows } = useTheme();
  const styles = useMemo(
    () => makeStyles(colors, typography, shadows),
    [colors, typography, shadows],
  );
  const insets = useSafeAreaInsets();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const params = useLocalSearchParams<{ typeKey?: string }>();
  const [typeKey, setTypeKey] = useState<string | undefined>(params.typeKey);

  useEffect(() => {
    if (params.typeKey) setTypeKey(params.typeKey);
  }, [params.typeKey]);
  const [status, setStatus] = useState<string | undefined>('active');
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  const debouncedQ = useDebouncedValue(q, 300);
  const debouncedTag = useDebouncedValue(tag, 300);
  const [showTag, setShowTag] = useState(false);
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

  const typesQ = useQuery({ queryKey: ['asset-types'], queryFn: listAssetTypes });
  const allAssetsForCountsQ = useQuery({
    queryKey: ['assets', { limit: 100 }],
    queryFn: () => listAssets({ limit: 100 }),
  });

  const sortedAssetTypes = useMemo(() => {
    const counts = countByKey(allAssetsForCountsQ.data?.assets, (a) => a.typeKey);
    return sortByUsage(
      typesQ.data?.assetTypes ?? [],
      (t) => t.key,
      counts,
      DEFAULT_ASSET_TYPE_ORDER,
    );
  }, [typesQ.data?.assetTypes, allAssetsForCountsQ.data?.assets]);
  const assetsQ = useQuery({
    queryKey: [
      'assets',
      {
        typeKey,
        status,
        q: debouncedQ.trim(),
        tag: debouncedTag.trim(),
      },
    ],
    queryFn: () =>
      listAssets({
        typeKey,
        status,
        q: debouncedQ.trim() || undefined,
        tag: debouncedTag.trim() || undefined,
        limit: 100,
      }),
    placeholderData: keepPreviousData,
  });

  const typeName = useMemo(() => {
    const map = new Map((typesQ.data?.assetTypes ?? []).map((t) => [t.key, t.name]));
    return (key: string) => map.get(key) ?? key;
  }, [typesQ.data]);

  const assets = assetsQ.data?.assets ?? [];
  const { ordered, onReorder } = useOrderedList(ORDER_KEY, assets);
  const total = assetsQ.data?.pagination?.total ?? assets.length;
  const listBottomPad = 72 + Math.max(insets.bottom, 8);
  const initialLoading = assetsQ.isLoading && !assetsQ.data;

  const renderItem = useCallback<SortableGridRenderItem<Asset>>(
    ({ item, index }) => {
      if (viewMode === 'card') {
        const imageUri = firstImageUri(item.attachments);
        const count = item.attachments?.length ?? 0;
        return (
          <AnimatedListItem index={index}>
          <Pressable
            onPress={() => router.push(`/(app)/asset/${item._id}`)}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}
          >
            <View style={styles.cardMedia}>
              {imageUri ? (
                <Image source={{ uri: imageUri }} style={styles.cardImage} resizeMode="cover" />
              ) : (
                <View style={styles.cardPlaceholder}>
                  <IconBubble name={typeIcon(item.typeKey)} size="lg" tone="muted" />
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
                {item.name}
              </Text>
              <Text style={[styles.price, { marginTop: 4 }]} numberOfLines={1}>
                {formatNpr(item.currentValuePaisa)}
              </Text>
              <Text style={[typography.caption, { marginTop: 2 }]} numberOfLines={1}>
                {typeName(item.typeKey)} · {item.status}
              </Text>
            </View>
          </Pressable>
          </AnimatedListItem>
        );
      }

      const area = item.customValues?.area_sqm;
      const weight = item.customValues?.net_weight_g;
      const owners = item.owners?.map((o) => o.name).join(', ');
      const metaBits = [
        typeName(item.typeKey),
        item.status,
        owners || null,
        typeof area === 'number' ? `${formatRopani(area)}` : null,
        typeof weight === 'number' ? `${formatTola(weight)}` : null,
      ].filter(Boolean);

      return (
        <AnimatedListItem index={index}>
        <Pressable
          onPress={() => router.push(`/(app)/asset/${item._id}`)}
          style={({ pressed }) => [styles.row, pressed && { opacity: 0.92 }]}
        >
          <AssetThumb
            typeKey={item.typeKey}
            attachments={item.attachments}
            size="sm"
            tone="primary"
          />
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={styles.rowTop}>
              <Text style={[typography.h3, { flex: 1 }]} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.price}>{formatNpr(item.currentValuePaisa)}</Text>
            </View>
            <Text style={[typography.caption, { marginTop: 2 }]} numberOfLines={1}>
              {metaBits.join(' · ')}
              {item.attachments?.length
                ? ` · ${item.attachments.length} file${item.attachments.length === 1 ? '' : 's'}`
                : ''}
            </Text>
            {item.tags?.length ? (
              <Text style={styles.tags} numberOfLines={1}>
                {item.tags.join(' · ')}
              </Text>
            ) : null}
          </View>
          <Icon name="drag-indicator" size={18} color={colors.subtle} />
        </Pressable>
        </AnimatedListItem>
      );
    },
    [colors.subtle, styles, typeName, typography, viewMode],
  );

  return (
    <Screen padded={false} safeBottom={false} style={{ paddingTop: 0, paddingBottom: 0 }}>
      <View style={{ flex: 1, paddingHorizontal: space.xl }}>
        <View style={styles.filters}>
          <View style={styles.searchRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Field
                leadingIcon="search"
                placeholder={`Search (${total})…`}
                value={q}
                onChangeText={setQ}
              />
            </View>
            <Pressable
              onPress={() => setShowTag((v) => !v)}
              hitSlop={6}
              accessibilityLabel="Filter by tag"
              style={[
                styles.tagBtn,
                (tag || showTag) && {
                  borderColor: colors.primary,
                  backgroundColor: colors.primarySoft,
                },
              ]}
            >
              <Icon
                name="sell"
                size={17}
                color={tag || showTag ? colors.primary : colors.muted}
              />
            </Pressable>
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

          {showTag || tag ? (
            <View style={{ marginTop: space.sm }}>
              <Field
                leadingIcon="sell"
                placeholder="Filter by tag"
                value={tag}
                onChangeText={setTag}
              />
            </View>
          ) : null}

          <View style={styles.segment}>
            {STATUS_OPTS.map((opt) => {
              const active = status === opt.s;
              return (
                <Pressable
                  key={String(opt.s)}
                  onPress={() => setStatus(opt.s)}
                  style={[styles.segmentItem, active && styles.segmentItemActive]}
                >
                  <Text
                    style={[styles.segmentText, active && styles.segmentTextActive]}
                    numberOfLines={1}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.typeScroll}
          >
            <TypeChip
              label="All"
              icon="apps"
              active={!typeKey}
              onPress={() => setTypeKey(undefined)}
            />
            {sortedAssetTypes.map((t) => (
              <TypeChip
                key={t._id}
                label={t.name}
                icon={typeIcon(t.key)}
                active={typeKey === t.key}
                onPress={() => setTypeKey(t.key)}
              />
            ))}
          </ScrollView>
        </View>

        {initialLoading ? (
          <Loading label="Loading assets…" />
        ) : ordered.length === 0 ? (
          assetsQ.isFetching ? (
            <Loading label="Updating…" />
          ) : (
            <Empty
              title="No assets"
              body="Add land, gold, vehicles, or documents."
              icon="inventory-2"
            />
          )
        ) : (
          <Animated.ScrollView
            ref={scrollRef}
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingBottom: listBottomPad, flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={
                  (assetsQ.isFetching || typesQ.isFetching) &&
                  !assetsQ.isLoading &&
                  !assetsQ.isPlaceholderData
                }
                onRefresh={() => {
                  void Promise.all([assetsQ.refetch(), typesQ.refetch()]);
                }}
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
              keyExtractor={(item) => item._id}
              rowGap={space.sm}
              columnGap={space.sm}
              dragActivationDelay={350}
              scrollableRef={scrollRef}
              onDragEnd={({ data }) => onReorder(data)}
            />
          </Animated.ScrollView>
        )}
      </View>

      <Fab icon="add" onPress={() => router.push('/(app)/asset/new')} />
    </Screen>
  );
}

function TypeChip({
  label,
  icon,
  active,
  onPress,
}: {
  label: string;
  icon: IconName;
  active?: boolean;
  onPress: () => void;
}) {
  const { colors, typography, shadows } = useTheme();
  const styles = useMemo(
    () => makeStyles(colors, typography, shadows),
    [colors, typography, shadows],
  );
  return (
    <Pressable onPress={onPress} style={[styles.typeChip, active && styles.typeChipActive]}>
      <Icon name={icon} size={14} color={active ? colors.onPrimary : colors.muted} />
      <Text style={[styles.typeChipText, active && styles.typeChipTextActive]}>{label}</Text>
    </Pressable>
  );
}

function makeStyles(
  colors: ColorTokens,
  _typography: TypographyTokens,
  shadows: ShadowTokens,
) {
  return {
    filters: {
      paddingTop: space.xs,
      paddingBottom: space.xs,
    },
    searchRow: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: space.xs,
    },
    tagBtn: {
      width: 38,
      height: 38,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    countActions: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: space.sm,
    },
    tagToggle: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: 4,
      paddingVertical: 4,
      paddingHorizontal: 8,
    },
    tagToggleText: {
      fontFamily: fonts.semibold,
      fontSize: 12,
      color: colors.muted,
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
    segment: {
      flexDirection: 'row' as const,
      backgroundColor: colors.surfaceMuted,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 3,
      marginTop: space.md,
      gap: 2,
    },
    segmentItem: {
      flex: 1,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      paddingVertical: 8,
      borderRadius: radius.sm,
    },
    segmentItemActive: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    segmentText: {
      fontFamily: fonts.semibold,
      fontSize: 12,
      color: colors.muted,
    },
    segmentTextActive: {
      color: colors.primary,
    },
    typeScroll: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: space.sm,
      paddingTop: space.md,
      paddingBottom: space.xs,
    },
    typeChip: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: radius.full,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    typeChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    typeChipText: {
      fontFamily: fonts.semibold,
      fontSize: 12,
      color: colors.ink,
    },
    typeChipTextActive: {
      color: colors.onPrimary,
    },
    row: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      paddingVertical: space.md,
      paddingHorizontal: space.md,
      borderWidth: 1,
      borderColor: colors.border,
      flexDirection: 'row' as const,
      gap: space.md,
      alignItems: 'center' as const,
      ...shadows.shadowCard,
    },
    rowTop: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: space.sm,
    },
    price: {
      fontFamily: fonts.bold,
      color: colors.primary,
      fontSize: 13,
    },
    tags: {
      marginTop: 3,
      fontFamily: fonts.medium,
      fontSize: 11,
      color: colors.accent,
    },
    cardRow: {
      gap: space.sm,
      marginBottom: space.sm,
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
