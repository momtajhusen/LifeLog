import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useLayoutEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import { deleteAsset, getAsset, listAssetTypes } from '@/api/assets';
import { AssetThumb } from '@/components/AssetThumb';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DocumentViewerModal } from '@/components/DocumentViewerModal';
import { Icon, IconBubble, type IconName } from '@/components/Icon';
import { LandMapPreview } from '@/components/LocationMapPicker';
import { Card, Chip, Empty, IconButton, Loading, Screen, SectionLabel } from '@/components/ui';
import { fonts, radius, space, useTheme } from '@/theme';
import type { VaultDocumentFile } from '@/types/api';
import { isImageAttachment, isPdfAttachment } from '@/utils/assetMedia';
import { formatBothCalendars } from '@/utils/bsDate';
import { formatGps, parseGps } from '@/utils/geo';
import { formatNpr } from '@/utils/money';
import { formatBigha, formatRopani, formatTola } from '@/utils/units';

export default function AssetDetailScreen() {
  const { colors, typography } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const navigation = useNavigation();
  const qc = useQueryClient();
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const assetQ = useQuery({
    queryKey: ['asset', id],
    queryFn: () => getAsset(id),
    enabled: Boolean(id),
  });
  const typesQ = useQuery({ queryKey: ['asset-types'], queryFn: listAssetTypes });

  useLayoutEffect(() => {
    const name = assetQ.data?.asset?.name;
    navigation.setOptions({ title: name || 'Asset' });
  }, [navigation, assetQ.data?.asset?.name]);

  const remove = useMutation({
    mutationFn: () => deleteAsset(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['assets'] });
      router.replace('/(app)/(tabs)/assets');
    },
  });

  const asset = assetQ.data?.asset;
  const files = useMemo<VaultDocumentFile[]>(
    () =>
      (asset?.attachments ?? []).map((a) => ({
        name: a.name,
        mimeType: a.mimeType,
        size: a.size,
        uri: a.uri,
      })),
    [asset?.attachments],
  );

  if (assetQ.isLoading) {
    return (
      <Screen style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Loading label="Loading asset…" />
      </Screen>
    );
  }

  if (!asset) {
    return (
      <Screen style={{ justifyContent: 'center' }}>
        <Empty title="Asset not found" body="It may have been deleted or moved." icon="search-off" />
      </Screen>
    );
  }

  const type = typesQ.data?.assetTypes.find(
    (t) => t._id === asset.typeId || t.key === asset.typeKey,
  );

  const cost = asset.costPaisa ?? 0;
  const current = asset.currentValuePaisa ?? 0;
  const gain = current - cost;
  const gainPct = cost > 0 ? (gain / cost) * 100 : 0;
  const gainUp = gain >= 0;

  const openViewer = (index: number) => {
    setViewerIndex(index);
    setViewerOpen(true);
  };

  const confirmDelete = () => setDeleteOpen(true);

  return (
    <Screen
      scroll
      refreshing={
        (assetQ.isRefetching || typesQ.isRefetching) && Boolean(assetQ.data)
      }
      onRefresh={() => {
        void Promise.all([assetQ.refetch(), typesQ.refetch()]);
      }}
    >
      <View style={{ marginBottom: space.md }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.md,
          }}
        >
          <AssetThumb
            typeKey={asset.typeKey}
            attachments={asset.attachments}
            size="md"
            tone="primary"
          />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              style={[typography.h2, { fontSize: 20, lineHeight: 26 }]}
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {asset.name}
            </Text>
            <Text style={[typography.caption, { marginTop: 2 }]} numberOfLines={1}>
              {type?.name ?? asset.typeKey}
            </Text>
          </View>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            marginTop: space.md,
          }}
        >
          {files.some((f) => f.uri) ? (
            <Pressable
              onPress={() => {
                const idx = files.findIndex((f) => Boolean(f.uri));
                openViewer(idx >= 0 ? idx : 0);
              }}
              accessibilityLabel="View"
              style={({ pressed }) => [
                {
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 9,
                  borderRadius: radius.md,
                  backgroundColor: colors.primary,
                },
                pressed && { opacity: 0.9 },
              ]}
            >
              <Icon name="visibility" size={17} color={colors.onPrimary} />
              <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.onPrimary }}>
                View
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => router.push(`/(app)/asset/edit/${asset._id}`)}
            accessibilityLabel="Edit"
            style={({ pressed }) => [
              {
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                paddingVertical: 9,
                borderRadius: radius.md,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
              },
              pressed && { opacity: 0.9 },
            ]}
          >
            <Icon name="edit" size={17} color={colors.primary} />
            <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.ink }}>
              Edit
            </Text>
          </Pressable>

          <Pressable
            onPress={confirmDelete}
            disabled={remove.isPending}
            accessibilityLabel="Delete"
            style={({ pressed }) => [
              {
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                paddingVertical: 9,
                borderRadius: radius.md,
                backgroundColor: colors.dangerContainer,
              },
              pressed && { opacity: 0.9 },
            ]}
          >
            {remove.isPending ? (
              <ActivityIndicator size="small" color={colors.danger} />
            ) : (
              <>
                <Icon name="delete-outline" size={17} color={colors.danger} />
                <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.danger }}>
                  Delete
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </View>

      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: space.xs,
          marginBottom: space.md,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: radius.full,
            backgroundColor: colors.primary,
          }}
        >
          <Icon name="flag" size={14} color={colors.onPrimary} />
          <Text
            style={{
              fontFamily: fonts.semibold,
              fontSize: 12,
              color: colors.onPrimary,
              textTransform: 'capitalize',
            }}
          >
            {asset.status}
          </Text>
        </View>

        {(asset.tags ?? []).slice(0, 5).map((t) => (
          <View
            key={t}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: radius.full,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <Icon name="label" size={14} color={colors.primary} />
            <Text
              style={{
                fontFamily: fonts.semibold,
                fontSize: 12,
                color: colors.ink,
              }}
            >
              {t}
            </Text>
          </View>
        ))}
      </View>

      <Card tone="primary">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <IconBubble name="payments" size="sm" tone="surface" />
          <Text style={[typography.micro, { color: 'rgba(255,255,255,0.7)' }]}>
            Current value
          </Text>
        </View>
        <Text style={[typography.value, { color: colors.white, marginTop: space.sm }]}>
          {formatNpr(current)}
        </Text>
        <View
          style={{
            flexDirection: 'row',
            marginTop: space.lg,
            gap: space.lg,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={[typography.caption, { color: 'rgba(255,255,255,0.65)' }]}>Cost</Text>
            <Text style={[typography.body, { color: colors.white, fontFamily: fonts.semibold }]}>
              {formatNpr(cost)}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[typography.caption, { color: 'rgba(255,255,255,0.65)' }]}>
              {gainUp ? 'Gain' : 'Loss'}
            </Text>
            <Text style={[typography.body, { color: colors.white, fontFamily: fonts.semibold }]}>
              {gainUp ? '+' : ''}
              {formatNpr(gain)} · {gainPct.toFixed(1)}%
            </Text>
          </View>
        </View>
      </Card>

      <Card style={{ marginTop: space.lg }}>
        <SectionLabel>Summary</SectionLabel>
        <Row icon="sell" label="Purchase / cost" value={formatNpr(cost)} />
        <Row
          icon="trending-up"
          label="Market / current"
          value={formatNpr(current)}
        />
        <Row
          icon="group"
          label="Owners"
          value={
            asset.owners?.map((o) => `${o.name} (${o.sharePercent}%)`).join(', ') || '—'
          }
        />
        <Row icon="folder" label="Papers location" value={asset.papersLocation || '—'} />
        <Row icon="label" label="Tags" value={asset.tags?.join(', ') || '—'} />
        <Row icon="notes" label="Notes" value={asset.notes || '—'} last />
      </Card>

      {(asset.attachments?.length ?? 0) > 0 ? (
        <Card style={{ marginTop: space.lg }}>
          <SectionLabel>Photo / PDF</SectionLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {asset.attachments!.map((a, i) => {
              const image = isImageAttachment(a);
              return (
                <Pressable
                  key={`${a.uri ?? a.name}-${i}`}
                  onPress={() => (a.uri ? openViewer(i) : undefined)}
                  style={({ pressed }) => [
                    {
                      width: '48%' as unknown as number,
                      aspectRatio: 1,
                      borderRadius: radius.lg,
                      overflow: 'hidden',
                      backgroundColor: colors.surfaceMuted,
                      borderWidth: 1,
                      borderColor: colors.border,
                      alignItems: 'center',
                      justifyContent: 'center',
                    },
                    pressed && { opacity: 0.92 },
                  ]}
                >
                  {image && a.uri ? (
                    <Image
                      source={{ uri: a.uri }}
                      style={{ width: '100%', height: '100%' }}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={{ alignItems: 'center', gap: 6, padding: space.md }}>
                      <IconBubble
                        name={isPdfAttachment(a) ? 'picture-as-pdf' : 'attach-file'}
                        size="md"
                        tone="muted"
                      />
                      <Text style={[typography.helper, { textAlign: 'center' }]} numberOfLines={2}>
                        {a.name}
                      </Text>
                    </View>
                  )}
                  {a.uri ? (
                    <View
                      style={{
                        position: 'absolute',
                        right: 8,
                        bottom: 8,
                        width: 28,
                        height: 28,
                        borderRadius: 14,
                        backgroundColor: 'rgba(11,18,32,0.72)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon name="visibility" size={16} color="#F8FAFC" />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </Card>
      ) : null}

      {(type?.fields?.length ?? 0) > 0 ? (
        <Card style={{ marginTop: space.lg }}>
          <SectionLabel>{type?.name ?? 'Type'} details</SectionLabel>
          {(type?.fields ?? []).map((field, i, arr) => {
            const raw = asset.customValues?.[field.key];
            let display = raw == null || raw === '' ? '—' : String(raw);
            if (field.type === 'money' && typeof raw === 'number') display = formatNpr(raw);
            if (field.type === 'date' && typeof raw === 'string') {
              display = formatBothCalendars(raw);
            }
            if (field.type === 'area' && typeof raw === 'number') {
              display = `${raw} m² · ${formatRopani(raw)} · ${formatBigha(raw)}`;
            }
            if (field.type === 'weight' && typeof raw === 'number') {
              display = `${raw} g · ${formatTola(raw)}`;
            }
            if (field.type === 'boolean') {
              display = raw ? 'Yes' : 'No';
            }
            if (field.key === 'gps') {
              const point = parseGps(raw);
              display = point ? formatGps(point) : display;
            }
            return (
              <View key={field.key}>
                <Row
                  icon={field.key === 'gps' ? 'place' : fieldIcon(field.type)}
                  label={field.label}
                  value={display}
                  last={field.key === 'gps' ? true : i === arr.length - 1}
                />
                {field.key === 'gps' ? <LandMapPreview gps={raw} /> : null}
                {field.key === 'gps' && i !== arr.length - 1 ? (
                  <View
                    style={{
                      height: 1,
                      backgroundColor: colors.border,
                      marginTop: space.md,
                      marginBottom: space.sm,
                    }}
                  />
                ) : null}
              </View>
            );
          })}
        </Card>
      ) : null}

      <DocumentViewerModal
        visible={viewerOpen}
        title={asset.name}
        files={files}
        initialIndex={viewerIndex}
        onClose={() => setViewerOpen(false)}
      />

      <ConfirmModal
        visible={deleteOpen}
        title="Delete asset?"
        message="This cannot be undone."
        tone="danger"
        confirmLabel="Delete"
        loading={remove.isPending}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => {
          setDeleteOpen(false);
          remove.mutate();
        }}
      />

      <View style={{ height: space['2xl'] }} />
    </Screen>
  );
}

function fieldIcon(type: string): IconName {
  switch (type) {
    case 'date':
      return 'event';
    case 'money':
      return 'payments';
    case 'weight':
      return 'fitness-center';
    case 'area':
      return 'crop-square';
    case 'boolean':
      return 'toggle-on';
    case 'select':
      return 'list';
    default:
      return 'info-outline';
  }
}

function Row({
  label,
  value,
  last,
  icon,
}: {
  label: string;
  value: string;
  last?: boolean;
  icon: IconName;
}) {
  const { colors, typography } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: space.md,
        paddingVertical: space.md,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: colors.border,
        alignItems: 'flex-start',
      }}
    >
      <IconBubble name={icon} size="sm" tone="muted" />
      <View style={{ flex: 1 }}>
        <Text style={typography.caption}>{label}</Text>
        <Text style={[typography.body, { marginTop: 2 }]}>{value}</Text>
      </View>
    </View>
  );
}
