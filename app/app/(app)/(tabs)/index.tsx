import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { listAssets, listAssetTypes } from '@/api/assets';
import { listDocuments } from '@/api/documents';
import { listPlans } from '@/api/plans';
import { AssetThumb } from '@/components/AssetThumb';
import { Icon, IconBubble, type IconName } from '@/components/Icon';
import { AnimatedSection } from '@/components/Motion';
import { Card, Empty, Loading, Screen, SectionLabel } from '@/components/ui';
import {
  fonts,
  radius,
  space,
  useTheme,
  type ColorTokens,
  type ShadowTokens,
} from '@/theme';
import type { DocumentCategory, VaultDocument } from '@/types/api';
import { typeIcon } from '@/utils/assetIcons';
import { formatBothCalendars } from '@/utils/bsDate';
import { formatNpr } from '@/utils/money';
import { planCategoryMeta } from '@/utils/planMeta';
import {
  DEFAULT_DOC_CATEGORY_ORDER,
  sortByUsage,
} from '@/utils/sortCategories';

const DOC_CATEGORIES: Array<{
  key: DocumentCategory;
  label: string;
  icon: IconName;
}> = [
  { key: 'land', label: 'Land', icon: 'landscape' },
  { key: 'identity', label: 'ID', icon: 'badge' },
  { key: 'vehicle', label: 'Vehicle', icon: 'directions-car' },
  { key: 'insurance', label: 'Insurance', icon: 'health-and-safety' },
  { key: 'investment', label: 'Invest', icon: 'trending-up' },
  { key: 'receipt', label: 'Receipt', icon: 'receipt' },
  { key: 'other', label: 'Other', icon: 'description' },
];

export default function DashboardScreen() {
  const { colors, typography, shadows } = useTheme();
  const styles = useMemo(() => makeStyles(colors, shadows), [colors, shadows]);

  const [selectedAssetType, setSelectedAssetType] = useState<string | null>(null);
  const [selectedDocCategory, setSelectedDocCategory] = useState<DocumentCategory | null>(
    null,
  );

  const assetsQ = useQuery({
    queryKey: ['assets', { limit: 100 }],
    queryFn: () => listAssets({ limit: 100 }),
  });
  const typesQ = useQuery({
    queryKey: ['asset-types'],
    queryFn: listAssetTypes,
  });
  const docsQ = useQuery({
    queryKey: ['documents', { category: 'all', limit: 100 }],
    queryFn: () => listDocuments({ limit: 100 }),
  });
  const plansQ = useQuery({
    queryKey: ['plans', 'all'],
    queryFn: () => listPlans({ category: 'all' }),
  });

  const assets = assetsQ.data?.assets ?? [];
  const active = assets.filter((a) => a.status === 'active');
  const assetTypes = typesQ.data?.assetTypes ?? [];
  const docs = docsQ.data?.documents ?? [];
  const docCounts = docsQ.data?.categoryCounts ?? {};
  const plans = plansQ.data?.plans ?? [];
  const planSummary = plansQ.data?.summary;

  const totalValue = active.reduce((sum, a) => sum + (a.currentValuePaisa ?? 0), 0);
  const totalCost = active.reduce((sum, a) => sum + (a.costPaisa ?? 0), 0);
  const gain = totalValue - totalCost;
  const gainPct = totalCost > 0 ? (gain / totalCost) * 100 : 0;
  const avgValue = active.length > 0 ? totalValue / active.length : 0;

  const byType = useMemo(() => {
    const map = new Map<
      string,
      { value: number; cost: number; count: number; items: typeof active }
    >();
    for (const a of active) {
      const cur = map.get(a.typeKey) ?? { value: 0, cost: 0, count: 0, items: [] };
      cur.value += a.currentValuePaisa ?? 0;
      cur.cost += a.costPaisa ?? 0;
      cur.count += 1;
      cur.items.push(a);
      map.set(a.typeKey, cur);
    }
    return [...map.entries()].sort((a, b) => {
      if (b[1].count !== a[1].count) return b[1].count - a[1].count;
      return b[1].value - a[1].value;
    });
  }, [active]);

  const docsByCategory = useMemo(() => {
    const map = new Map<DocumentCategory, VaultDocument[]>();
    for (const d of docs) {
      const list = map.get(d.category) ?? [];
      list.push(d);
      map.set(d.category, list);
    }
    return map;
  }, [docs]);

  const topAssets = useMemo(
    () =>
      [...active]
        .sort((a, b) => (b.currentValuePaisa ?? 0) - (a.currentValuePaisa ?? 0))
        .slice(0, 5),
    [active],
  );

  // Show trip plans first, then active plans sorted by progress
  const featuredPlans = useMemo(() => {
    const activePlans = plans.filter((p) => p.status !== 'paused');
    return [...activePlans]
      .sort((a, b) => {
        if (a.category === 'trip' && b.category !== 'trip') return -1;
        if (b.category === 'trip' && a.category !== 'trip') return 1;
        return (b.savedPaisa ?? 0) - (a.savedPaisa ?? 0);
      })
      .slice(0, 4);
  }, [plans]);

  const typeLabel = (key: string) =>
    assetTypes.find((t) => t.key === key)?.name ?? key.replace(/_/g, ' ');

  const today = formatBothCalendars(new Date().toISOString());

  const refreshing =
    (assetsQ.isRefetching ||
      typesQ.isRefetching ||
      docsQ.isRefetching ||
      plansQ.isRefetching) &&
    Boolean(assetsQ.data);

  const onRefresh = () => {
    void Promise.all([
      assetsQ.refetch(),
      typesQ.refetch(),
      docsQ.refetch(),
      plansQ.refetch(),
    ]);
  };

  if (assetsQ.isLoading && !assetsQ.data) {
    return (
      <Screen safeBottom={false} style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Loading label="Loading dashboard…" />
      </Screen>
    );
  }

  const expandedDocList = selectedDocCategory
    ? docsByCategory.get(selectedDocCategory) ?? []
    : [];

  return (
    <Screen scroll safeBottom={false} refreshing={refreshing} onRefresh={onRefresh}>
      {/* Hero Net Worth */}
      <Card tone="primary" style={styles.hero}>
        <View style={styles.heroTop}>
          <Text style={styles.heroEyebrow}>Net worth · active</Text>
          <View style={styles.heroDatePill}>
            <Icon name="calendar-today" size={14} color="rgba(255,255,255,0.85)" />
            <Text style={styles.heroDateText} numberOfLines={1}>
              {today}
            </Text>
          </View>
        </View>

        <Text
          style={styles.heroValue}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.55}
        >
          {formatNpr(totalValue)}
        </Text>

        <View style={styles.heroMetrics}>
          <View style={styles.heroMetric}>
            <Text style={styles.heroMetricLabel}>Cost basis</Text>
            <Text
              style={styles.heroMetricValue}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {formatNpr(totalCost)}
            </Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroMetric}>
            <Text style={styles.heroMetricLabel}>Unrealized</Text>
            <Text
              style={[
                styles.heroMetricValue,
                { color: gain >= 0 ? '#A7F3D0' : '#FECACA' },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {gain >= 0 ? '+' : ''}
              {formatNpr(gain)}
            </Text>
            <Text style={styles.heroMetricHint}>{gainPct.toFixed(1)}%</Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroMetric}>
            <Text style={styles.heroMetricLabel}>Avg / asset</Text>
            <Text
              style={styles.heroMetricValue}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {formatNpr(avgValue)}
            </Text>
          </View>
        </View>
      </Card>

      {/* 1. Assets by Category (tappable drill-down) */}
      <AnimatedSection index={1} style={styles.section}>
        <View style={styles.sectionHead}>
          <SectionLabel>Assets by category</SectionLabel>
          <Pressable onPress={() => router.push('/(app)/(tabs)/assets')}>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>

        {byType.length === 0 ? (
          <Card>
            <Empty title="No active assets" icon="inventory-2" />
          </Card>
        ) : (
          <View style={{ gap: space.sm }}>
            {byType.map(([key, data]) => {
              const pct = totalValue > 0 ? Math.round((data.value / totalValue) * 100) : 0;
              const isOpen = selectedAssetType === key;
              return (
                <Card key={key} style={{ padding: space.md }}>
                  <Pressable
                    onPress={() => setSelectedAssetType(isOpen ? null : key)}
                    style={({ pressed }) => [pressed && { opacity: 0.9 }]}
                  >
                    <View style={styles.catRow}>
                      <IconBubble name={typeIcon(key)} size="sm" tone="primary" />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={styles.catTitle} numberOfLines={1}>
                          {typeLabel(key)}
                        </Text>
                        <Text style={typography.caption} numberOfLines={1}>
                          {data.count} {data.count === 1 ? 'asset' : 'assets'} · {pct}%
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end', flexShrink: 0 }}>
                        <Text style={styles.catAmount} numberOfLines={1}>
                          {formatNpr(data.value)}
                        </Text>
                        <Icon
                          name={isOpen ? 'expand-less' : 'expand-more'}
                          size={18}
                          color={colors.muted}
                        />
                      </View>
                    </View>

                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, { width: `${pct}%` }]} />
                    </View>
                  </Pressable>

                  {isOpen ? (
                    <View style={styles.drillList}>
                      {data.items.map((a, idx) => (
                        <Pressable
                          key={a._id}
                          onPress={() => router.push(`/(app)/asset/${a._id}`)}
                          style={({ pressed }) => [
                            styles.drillRow,
                            idx > 0 && styles.drillBorder,
                            pressed && { opacity: 0.85 },
                          ]}
                        >
                          <AssetThumb
                            typeKey={a.typeKey}
                            attachments={a.attachments}
                            size="sm"
                          />
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <Text style={styles.drillTitle} numberOfLines={1}>
                              {a.name}
                            </Text>
                            <Text style={typography.caption} numberOfLines={1}>
                              {a.owners?.[0]?.name || 'Family'}
                            </Text>
                          </View>
                          <Text style={styles.drillValue} numberOfLines={1}>
                            {formatNpr(a.currentValuePaisa)}
                          </Text>
                          <Icon name="chevron-right" size={18} color={colors.muted} />
                        </Pressable>
                      ))}
                      <Pressable
                        onPress={() =>
                          router.push({
                            pathname: '/(app)/(tabs)/assets',
                            params: { typeKey: key },
                          })
                        }
                        style={styles.drillFooter}
                      >
                        <Text style={styles.seeAll}>
                          Open {typeLabel(key)} in Assets
                        </Text>
                        <Icon name="arrow-forward" size={14} color={colors.primary} />
                      </Pressable>
                    </View>
                  ) : null}
                </Card>
              );
            })}
          </View>
        )}
      </AnimatedSection>

      {/* 2. Documents by Category (tap category → tap document) */}
      <AnimatedSection index={2} style={styles.section}>
        <View style={styles.sectionHead}>
          <SectionLabel>Documents by category</SectionLabel>
          <Pressable onPress={() => router.push('/(app)/(tabs)/documents')}>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>

        <View style={styles.docGrid}>
          {sortByUsage(
            DOC_CATEGORIES,
            (c) => c.key,
            docCounts,
            DEFAULT_DOC_CATEGORY_ORDER,
          ).map((cat) => {
            const count = docCounts[cat.key] ?? docsByCategory.get(cat.key)?.length ?? 0;
            const activeCat = selectedDocCategory === cat.key;
            return (
              <Pressable
                key={cat.key}
                onPress={() =>
                  setSelectedDocCategory(activeCat ? null : cat.key)
                }
                style={({ pressed }) => [
                  styles.docTile,
                  activeCat && styles.docTileActive,
                  pressed && { opacity: 0.9 },
                ]}
              >
                <IconBubble
                  name={cat.icon}
                  size="sm"
                  tone={activeCat ? 'primary' : 'muted'}
                />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.docTileLabel} numberOfLines={1}>
                    {cat.label}
                  </Text>
                  <Text style={typography.caption} numberOfLines={1}>
                    {count} {count === 1 ? 'doc' : 'docs'}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {selectedDocCategory ? (
          <Card style={{ marginTop: space.sm, padding: space.md }}>
            <View style={styles.sectionHead}>
              <Text style={styles.catTitle}>
                {DOC_CATEGORIES.find((c) => c.key === selectedDocCategory)?.label} documents
              </Text>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/(app)/(tabs)/documents',
                    params: { category: selectedDocCategory },
                  })
                }
              >
                <Text style={styles.seeAll}>Open tab</Text>
              </Pressable>
            </View>

            {expandedDocList.length === 0 ? (
              <Text style={[typography.caption, { marginTop: space.sm }]}>
                No documents in this category yet.
              </Text>
            ) : (
              <View style={{ marginTop: space.xs }}>
                {expandedDocList.map((doc, idx) => (
                  <Pressable
                    key={doc._id}
                    onPress={() => router.push(`/(app)/documents/${doc._id}`)}
                    style={({ pressed }) => [
                      styles.drillRow,
                      idx > 0 && styles.drillBorder,
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <IconBubble
                      name={
                        doc.mimeType?.includes('pdf') ? 'picture-as-pdf' : 'description'
                      }
                      size="sm"
                      tone="muted"
                    />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.drillTitle} numberOfLines={1}>
                        {doc.title}
                      </Text>
                      <Text style={typography.caption} numberOfLines={1}>
                        {doc.fileCount ?? 1}{' '}
                        {(doc.fileCount ?? 1) === 1 ? 'file' : 'files'}
                      </Text>
                    </View>
                    <Icon name="chevron-right" size={18} color={colors.muted} />
                  </Pressable>
                ))}
              </View>
            )}
          </Card>
        ) : null}
      </AnimatedSection>

      {/* 3. Plans & Trip Goals */}
      <AnimatedSection index={3} style={styles.section}>
        <View style={styles.sectionHead}>
          <SectionLabel>Plans & trip goals</SectionLabel>
          <Pressable onPress={() => router.push('/(app)/(tabs)/plans')}>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>

        {featuredPlans.length === 0 ? (
          <Card>
            <Empty title="No plans yet" icon="savings" />
          </Card>
        ) : (
          <Card style={{ padding: space.md }}>
            {planSummary ? (
              <View style={styles.planSummaryBar}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={typography.caption}>Total saved across plans</Text>
                  <Text
                    style={styles.planSummaryAmount}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                  >
                    {formatNpr(planSummary.totalSavedPaisa)}{' '}
                    <Text style={typography.caption}>
                      / {formatNpr(planSummary.totalTargetPaisa)}
                    </Text>
                  </Text>
                </View>
                <View style={styles.pctPill}>
                  <Text style={styles.pctPillText}>{planSummary.overallPct}%</Text>
                </View>
              </View>
            ) : null}

            {featuredPlans.map((plan, idx) => {
              const meta = planCategoryMeta(plan.category);
              const pct =
                plan.progressPct ??
                (plan.targetPaisa > 0
                  ? Math.min(100, Math.round((plan.savedPaisa / plan.targetPaisa) * 100))
                  : 0);
              const done = plan.status === 'completed' || pct >= 100;
              return (
                <Pressable
                  key={plan._id}
                  onPress={() => router.push(`/(app)/plans/${plan._id}`)}
                  style={({ pressed }) => [
                    styles.planRow,
                    (idx > 0 || Boolean(planSummary)) && styles.drillBorder,
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <IconBubble
                    name={meta.icon}
                    size="sm"
                    tone={done ? 'success' : 'primary'}
                  />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: space.sm,
                      }}
                    >
                      <Text style={styles.drillTitle} numberOfLines={1}>
                        {plan.title}
                      </Text>
                      <Text
                        style={{
                          fontFamily: fonts.bold,
                          fontSize: 12,
                          color: done ? colors.success : colors.primary,
                          flexShrink: 0,
                        }}
                      >
                        {pct}%
                      </Text>
                    </View>
                    <Text style={typography.caption} numberOfLines={1}>
                      {meta.label}
                      {plan.category === 'trip' && plan.destination
                        ? ` · ${plan.destination}`
                        : ''}
                      {' · '}
                      {formatNpr(plan.savedPaisa)} / {formatNpr(plan.targetPaisa)}
                    </Text>
                    <View style={[styles.progressTrack, { marginTop: 6 }]}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${pct}%`,
                            backgroundColor: done ? colors.success : colors.primary,
                          },
                        ]}
                      />
                    </View>
                  </View>
                  <Icon name="chevron-right" size={18} color={colors.muted} />
                </Pressable>
              );
            })}
          </Card>
        )}
      </AnimatedSection>

      {/* 4. Top Assets Detail Breakdown */}
      {topAssets.length > 0 ? (
        <AnimatedSection index={4} style={styles.section}>
          <View style={styles.sectionHead}>
            <SectionLabel>Top assets</SectionLabel>
            <Pressable onPress={() => router.push('/(app)/(tabs)/assets')}>
              <Text style={styles.seeAll}>All assets</Text>
            </Pressable>
          </View>

          <Card style={{ padding: space.md }}>
            {topAssets.map((a, idx) => {
              const cur = a.currentValuePaisa ?? 0;
              const cost = a.costPaisa ?? 0;
              const diff = cur - cost;
              return (
                <Pressable
                  key={a._id}
                  onPress={() => router.push(`/(app)/asset/${a._id}`)}
                  style={({ pressed }) => [
                    styles.drillRow,
                    idx > 0 && styles.drillBorder,
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <AssetThumb
                    typeKey={a.typeKey}
                    attachments={a.attachments}
                    size="sm"
                  />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.drillTitle} numberOfLines={1}>
                      {a.name}
                    </Text>
                    <Text style={typography.caption} numberOfLines={1}>
                      {typeLabel(a.typeKey)} · {a.owners?.[0]?.name || 'Family'}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', flexShrink: 0 }}>
                    <Text style={styles.drillValue} numberOfLines={1}>
                      {formatNpr(cur)}
                    </Text>
                    {cost > 0 ? (
                      <Text
                        style={{
                          fontFamily: fonts.semibold,
                          fontSize: 11,
                          color: diff >= 0 ? colors.success : colors.danger,
                        }}
                        numberOfLines={1}
                      >
                        {diff >= 0 ? '+' : ''}
                        {formatNpr(diff)}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </Card>
        </AnimatedSection>
      ) : null}

      <View style={{ height: space['2xl'] }} />
    </Screen>
  );
}

function makeStyles(colors: ColorTokens, shadows: ShadowTokens) {
  return {
    hero: {
      marginTop: 0,
      paddingBottom: space.lg,
    },
    heroTop: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'space-between' as const,
      gap: space.sm,
    },
    heroEyebrow: {
      fontFamily: fonts.semibold,
      fontSize: 12,
      letterSpacing: 0.6,
      textTransform: 'uppercase' as const,
      color: 'rgba(255,255,255,0.75)',
      flexShrink: 1,
    },
    heroValue: {
      fontFamily: fonts.extrabold,
      fontSize: 32,
      lineHeight: 38,
      color: colors.white,
      marginTop: space.sm,
      letterSpacing: -0.8,
      width: '100%' as unknown as number,
    },
    heroDatePill: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: 6,
      backgroundColor: 'rgba(255,255,255,0.14)',
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: radius.full,
      flexShrink: 0,
    },
    heroDateText: {
      fontFamily: fonts.medium,
      fontSize: 11,
      color: 'rgba(255,255,255,0.9)',
    },
    heroMetrics: {
      flexDirection: 'row' as const,
      marginTop: space.lg,
      gap: space.sm,
      alignItems: 'flex-start' as const,
    },
    heroMetric: {
      flex: 1,
      minWidth: 0,
    },
    heroMetricLabel: {
      fontFamily: fonts.medium,
      fontSize: 11,
      color: 'rgba(255,255,255,0.7)',
    },
    heroMetricValue: {
      fontFamily: fonts.bold,
      fontSize: 13,
      color: colors.white,
      marginTop: 4,
    },
    heroMetricHint: {
      fontFamily: fonts.medium,
      fontSize: 11,
      color: 'rgba(255,255,255,0.65)',
      marginTop: 2,
    },
    heroDivider: {
      width: 1,
      backgroundColor: 'rgba(255,255,255,0.18)',
      marginVertical: 2,
    },
    section: {
      marginTop: space.xl,
    },
    sectionHead: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'space-between' as const,
      marginBottom: space.xs,
    },
    seeAll: {
      fontFamily: fonts.bold,
      fontSize: 12,
      color: colors.primary,
    },
    catRow: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: space.md,
    },
    catTitle: {
      fontFamily: fonts.bold,
      fontSize: 15,
      color: colors.ink,
    },
    catAmount: {
      fontFamily: fonts.bold,
      fontSize: 14,
      color: colors.ink,
    },
    progressTrack: {
      height: 5,
      borderRadius: 3,
      backgroundColor: colors.surfaceContainerHigh,
      marginTop: space.sm,
      overflow: 'hidden' as const,
    },
    progressFill: {
      height: '100%' as unknown as number,
      borderRadius: 3,
      backgroundColor: colors.primary,
    },
    drillList: {
      marginTop: space.md,
      paddingTop: space.sm,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    drillRow: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: space.sm,
      paddingVertical: 10,
    },
    drillBorder: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    drillTitle: {
      fontFamily: fonts.semibold,
      fontSize: 14,
      color: colors.ink,
      flexShrink: 1,
    },
    drillValue: {
      fontFamily: fonts.bold,
      fontSize: 13,
      color: colors.ink,
      flexShrink: 0,
    },
    drillFooter: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      gap: 4,
      paddingTop: space.sm,
      marginTop: space.xs,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    docGrid: {
      flexDirection: 'row' as const,
      flexWrap: 'wrap' as const,
      gap: space.sm,
    },
    docTile: {
      width: '48%' as unknown as number,
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: space.sm,
      padding: space.md,
      borderRadius: radius.xl,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      ...shadows.shadowCard,
    },
    docTileActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    docTileLabel: {
      fontFamily: fonts.bold,
      fontSize: 14,
      color: colors.ink,
    },
    planSummaryBar: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'space-between' as const,
      gap: space.sm,
      paddingBottom: space.sm,
    },
    planSummaryAmount: {
      fontFamily: fonts.bold,
      fontSize: 15,
      color: colors.ink,
      marginTop: 2,
    },
    pctPill: {
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: colors.primaryCardBorder,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: radius.full,
      flexShrink: 0,
    },
    pctPillText: {
      fontFamily: fonts.bold,
      fontSize: 12,
      color: colors.primary,
    },
    planRow: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: space.sm,
      paddingVertical: 10,
    },
  };
}
